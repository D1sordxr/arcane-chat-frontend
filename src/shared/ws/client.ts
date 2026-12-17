import { env } from '@/shared/config'
import type {
  SocketLike,
  WebSocketFactory,
  WsConnectionStatus,
  WsMessage,
  WsOutgoingRequest,
  WsResponse,
  WsSendMessageBody,
} from './types'

const READY_STATE_OPEN = 1

export interface ChatWebSocketClientOptions {
  url?: string
  socketFactory?: WebSocketFactory
  baseReconnectDelayMs?: number
  maxReconnectDelayMs?: number
  jitterRatio?: number
  ackTimeoutMs?: number
  random?: () => number
}

interface PendingRequest {
  id: number
  payload: string
  resolve: (message: WsMessage) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

type StatusListener = (status: WsConnectionStatus) => void
type BroadcastListener = (message: WsMessage) => void
type VoidListener = () => void

export class ChatWebSocketClient {
  private readonly url: string
  private readonly socketFactory: WebSocketFactory
  private readonly baseReconnectDelayMs: number
  private readonly maxReconnectDelayMs: number
  private readonly jitterRatio: number
  private readonly ackTimeoutMs: number
  private readonly random: () => number

  private socket: SocketLike | null = null
  private status: WsConnectionStatus = 'idle'
  private shouldReconnect = false
  private hasConnectedOnce = false
  private reconnectAttempts = 0
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private nextRequestId = 1

  private readonly pending = new Map<number, PendingRequest>()
  private readonly queue: PendingRequest[] = []
  private readonly recentBroadcastKeys = new Map<string, number>()

  private readonly statusListeners = new Set<StatusListener>()
  private readonly broadcastListeners = new Set<BroadcastListener>()
  private readonly reconnectListeners = new Set<VoidListener>()
  private readonly unauthorizedListeners = new Set<VoidListener>()

  constructor(options: ChatWebSocketClientOptions = {}) {
    this.url = options.url ?? env.wsUrl
    this.socketFactory = options.socketFactory ?? ((url) => new WebSocket(url))
    this.baseReconnectDelayMs = options.baseReconnectDelayMs ?? 1000
    this.maxReconnectDelayMs = options.maxReconnectDelayMs ?? 30000
    this.jitterRatio = options.jitterRatio ?? 0.25
    this.ackTimeoutMs = options.ackTimeoutMs ?? 12000
    this.random = options.random ?? Math.random
  }

  getStatus(): WsConnectionStatus {
    return this.status
  }

  connect(): void {
    this.shouldReconnect = true
    if (this.socket && (this.status === 'connecting' || this.status === 'connected')) {
      return
    }
    this.clearReconnectTimer()
    this.openSocket()
  }

  reconnectNow(): void {
    if (!this.shouldReconnect) {
      this.connect()
      return
    }
    this.clearReconnectTimer()
    this.reconnectAttempts = 0
    this.teardownSocket()
    this.openSocket()
  }

  disconnect(): void {
    this.shouldReconnect = false
    this.hasConnectedOnce = false
    this.reconnectAttempts = 0
    this.clearReconnectTimer()
    this.teardownSocket()
    this.rejectAllRequests(new Error('Соединение закрыто'))
    this.recentBroadcastKeys.clear()
    this.setStatus('idle')
  }

  sendMessage(input: {
    chatId: string
    content: string
    idempotencyKey: string
  }): Promise<WsMessage> {
    if (!this.shouldReconnect && this.status !== 'connected') {
      return Promise.reject(new Error('Нет подключения к серверу'))
    }

    const id = this.nextRequestId
    this.nextRequestId += 1

    const body: WsSendMessageBody = {
      chat_id: input.chatId,
      content: input.content,
      idempotency_key: input.idempotencyKey,
    }
    const frame: WsOutgoingRequest = {
      id,
      operation: 'send_message',
      body,
    }
    const payload = JSON.stringify(frame)

    return new Promise<WsMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.removeQueuedById(id)
        const pendingEntry = this.pending.get(id)
        if (pendingEntry) {
          this.pending.delete(id)
        }
        reject(new Error('Превышено время ожидания ответа сервера'))
      }, this.ackTimeoutMs)

      const entry: PendingRequest = {
        id,
        payload,
        resolve,
        reject,
        timer,
      }

      if (this.socket && this.socket.readyState === READY_STATE_OPEN) {
        this.pending.set(id, entry)
        try {
          this.socket.send(payload)
        } catch {
          clearTimeout(timer)
          this.pending.delete(id)
          reject(new Error('Не удалось отправить сообщение'))
        }
        return
      }

      this.queue.push(entry)
    })
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener)
    return () => {
      this.statusListeners.delete(listener)
    }
  }

  onBroadcast(listener: BroadcastListener): () => void {
    this.broadcastListeners.add(listener)
    return () => {
      this.broadcastListeners.delete(listener)
    }
  }

  onReconnect(listener: VoidListener): () => void {
    this.reconnectListeners.add(listener)
    return () => {
      this.reconnectListeners.delete(listener)
    }
  }

  onUnauthorized(listener: VoidListener): () => void {
    this.unauthorizedListeners.add(listener)
    return () => {
      this.unauthorizedListeners.delete(listener)
    }
  }

  private openSocket(): void {
    this.setStatus(this.hasConnectedOnce ? 'reconnecting' : 'connecting')

    let socket: SocketLike
    try {
      socket = this.socketFactory(this.url)
    } catch {
      this.scheduleReconnect()
      return
    }

    this.socket = socket

    socket.onopen = () => {
      if (this.socket !== socket) {
        return
      }
      const isReconnect = this.hasConnectedOnce
      this.hasConnectedOnce = true
      this.reconnectAttempts = 0
      this.setStatus('connected')
      this.flushQueue()
      if (isReconnect) {
        for (const listener of this.reconnectListeners) {
          listener()
        }
      }
    }

    socket.onmessage = (event: MessageEvent) => {
      if (this.socket !== socket) {
        return
      }
      this.handleRawMessage(event.data)
    }

    socket.onerror = () => {}

    socket.onclose = () => {
      if (this.socket !== socket) {
        return
      }
      this.socket = null
      this.rejectInFlightRequests(new Error('Соединение потеряно'))

      if (this.shouldReconnect) {
        this.scheduleReconnect()
      } else {
        this.setStatus('disconnected')
      }
    }
  }

  private handleRawMessage(rawData: unknown): void {
    if (typeof rawData !== 'string') {
      return
    }

    let frame: WsResponse
    try {
      frame = JSON.parse(rawData) as WsResponse
    } catch {
      return
    }

    if (frame.error === 'unauthorized') {
      this.handleUnauthorized()
      return
    }

    if (frame.operation_type === 'send_message' && typeof frame.id === 'number') {
      const entry = this.pending.get(frame.id)
      if (!entry) {
        return
      }
      this.pending.delete(frame.id)
      clearTimeout(entry.timer)

      if (frame.success && frame.data) {
        entry.resolve(frame.data)
      } else {
        entry.reject(new Error(frame.error || 'Не удалось отправить сообщение'))
      }
      return
    }

    if (frame.operation_type === 'broadcast' && frame.success && frame.data) {
      if (this.isDuplicateBroadcast(frame.data)) {
        return
      }
      for (const listener of this.broadcastListeners) {
        listener(frame.data)
      }
    }
  }

  private isDuplicateBroadcast(message: WsMessage): boolean {
    const key = `${String(message.id)}:${message.is_edited ? 1 : 0}:${message.content ?? ''}:${message.voice?.object_key ?? ''}`
    const now = Date.now()

    if (this.recentBroadcastKeys.has(key)) {
      return true
    }

    this.recentBroadcastKeys.set(key, now)

    if (this.recentBroadcastKeys.size > 500) {
      for (const [entryKey, timestamp] of this.recentBroadcastKeys) {
        if (now - timestamp > 60_000 || this.recentBroadcastKeys.size > 300) {
          this.recentBroadcastKeys.delete(entryKey)
        }
      }
    }

    return false
  }

  private handleUnauthorized(): void {
    this.shouldReconnect = false
    this.clearReconnectTimer()
    this.teardownSocket()
    this.rejectAllRequests(new Error('unauthorized'))
    this.setStatus('disconnected')
    for (const listener of this.unauthorizedListeners) {
      listener()
    }
  }

  private flushQueue(): void {
    if (!this.socket || this.socket.readyState !== READY_STATE_OPEN) {
      return
    }

    while (this.queue.length > 0) {
      const next = this.queue.shift()
      if (!next) {
        break
      }
      this.pending.set(next.id, next)
      try {
        this.socket.send(next.payload)
      } catch {
        clearTimeout(next.timer)
        this.pending.delete(next.id)
        next.reject(new Error('Не удалось отправить сообщение'))
      }
    }
  }

  private scheduleReconnect(): void {
    if (!this.shouldReconnect) {
      return
    }

    this.setStatus('reconnecting')
    this.clearReconnectTimer()

    const exponential = Math.min(
      this.maxReconnectDelayMs,
      this.baseReconnectDelayMs * 2 ** this.reconnectAttempts,
    )
    const jitterMultiplier = 1 - this.jitterRatio + this.random() * this.jitterRatio * 2
    const delay = Math.max(this.baseReconnectDelayMs, Math.round(exponential * jitterMultiplier))

    this.reconnectAttempts += 1
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      if (this.shouldReconnect) {
        this.openSocket()
      }
    }, delay)
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private teardownSocket(): void {
    if (!this.socket) {
      return
    }
    const current = this.socket
    this.socket = null
    current.onopen = null
    current.onmessage = null
    current.onerror = null
    current.onclose = null
    try {
      current.close(1000, 'client disconnect')
    } catch {
      return
    }
  }

  private removeQueuedById(id: number): void {
    const index = this.queue.findIndex((item) => item.id === id)
    if (index >= 0) {
      this.queue.splice(index, 1)
    }
  }

  private rejectInFlightRequests(error: Error): void {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer)
      entry.reject(error)
    }
    this.pending.clear()
  }

  private rejectAllRequests(error: Error): void {
    this.rejectInFlightRequests(error)
    while (this.queue.length > 0) {
      const entry = this.queue.shift()
      if (entry) {
        clearTimeout(entry.timer)
        entry.reject(error)
      }
    }
  }

  private setStatus(nextStatus: WsConnectionStatus): void {
    if (this.status === nextStatus) {
      return
    }
    this.status = nextStatus
    for (const listener of this.statusListeners) {
      listener(nextStatus)
    }
  }
}

export const wsClient = new ChatWebSocketClient()
