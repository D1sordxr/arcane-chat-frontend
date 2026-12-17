import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatWebSocketClient } from './client'
import type { SocketLike, WsConnectionStatus, WsMessage } from './types'

class MockSocket implements SocketLike {
  readyState = 0
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  readonly sent: string[] = []
  closed = false

  send(data: string): void {
    this.sent.push(data)
  }

  close(): void {
    this.closed = true
    this.readyState = 3
  }

  emitOpen(): void {
    this.readyState = 1
    this.onopen?.(new Event('open'))
  }

  emitMessage(payload: unknown): void {
    const data = typeof payload === 'string' ? payload : JSON.stringify(payload)
    this.onmessage?.({ data } as MessageEvent)
  }

  emitClose(): void {
    this.readyState = 3
    this.onclose?.({} as CloseEvent)
  }
}

describe('shared/ws/ChatWebSocketClient', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('queues messages while connecting and resolves correlated send_message ACK', async () => {
    const sockets: MockSocket[] = []
    const client = new ChatWebSocketClient({
      url: 'ws://localhost:8081/ws',
      socketFactory: () => {
        const s = new MockSocket()
        sockets.push(s)
        return s
      },
    })

    client.connect()
    expect(client.getStatus()).toBe('connecting')

    const sendPromise = client.sendMessage({
      chatId: 'chat-1',
      content: 'hello',
      idempotencyKey: 'key-1',
    })

    expect(sockets[0].sent).toHaveLength(0)

    sockets[0].emitOpen()
    expect(client.getStatus()).toBe('connected')
    expect(sockets[0].sent).toHaveLength(1)

    const outgoing = JSON.parse(sockets[0].sent[0]) as {
      id: number
      operation: string
      body: { chat_id: string; content: string; idempotency_key: string }
    }
    expect(outgoing).toEqual({
      id: 1,
      operation: 'send_message',
      body: {
        chat_id: 'chat-1',
        content: 'hello',
        idempotency_key: 'key-1',
      },
    })

    const ackData: WsMessage = {
      id: 42,
      user_id: 'user-1',
      chat_id: 'chat-1',
      type: 'text',
      content: 'hello',
      timestamp: '2026-12-17T01:00:00Z',
    }
    sockets[0].emitMessage({
      id: 1,
      operation_type: 'send_message',
      success: true,
      data: ackData,
    })

    await expect(sendPromise).resolves.toEqual(ackData)
  })

  it('rejects sendMessage when server responds with error ACK', async () => {
    const sockets: MockSocket[] = []
    const client = new ChatWebSocketClient({
      url: 'ws://localhost:8081/ws',
      socketFactory: () => {
        const s = new MockSocket()
        sockets.push(s)
        return s
      },
    })

    client.connect()
    sockets[0].emitOpen()

    const sendPromise = client.sendMessage({
      chatId: 'chat-1',
      content: 'blocked',
      idempotencyKey: 'key-2',
    })

    sockets[0].emitMessage({
      id: 1,
      operation_type: 'send_message',
      success: false,
      error: 'chat access denied',
    })

    await expect(sendPromise).rejects.toThrow('chat access denied')
  })

  it('deduplicates identical broadcast messages', () => {
    const sockets: MockSocket[] = []
    const client = new ChatWebSocketClient({
      url: 'ws://localhost:8081/ws',
      socketFactory: () => {
        const s = new MockSocket()
        sockets.push(s)
        return s
      },
    })

    const received: WsMessage[] = []
    client.onBroadcast((msg) => received.push(msg))
    client.connect()
    sockets[0].emitOpen()

    const broadcastPayload = {
      operation_type: 'broadcast',
      success: true,
      data: {
        id: 77,
        user_id: 'user-2',
        chat_id: 'chat-1',
        type: 'text',
        content: 'hi there',
        timestamp: '2026-12-17T01:01:00Z',
      },
    }

    sockets[0].emitMessage(broadcastPayload)
    sockets[0].emitMessage(broadcastPayload)

    expect(received).toHaveLength(1)
    expect(received[0].id).toBe(77)
  })

  it('reconnects with exponential backoff and triggers onReconnect callback', () => {
    const sockets: MockSocket[] = []
    const statuses: WsConnectionStatus[] = []
    let reconnectCount = 0

    const client = new ChatWebSocketClient({
      url: 'ws://localhost:8081/ws',
      baseReconnectDelayMs: 1000,
      maxReconnectDelayMs: 8000,
      jitterRatio: 0,
      random: () => 0.5,
      socketFactory: () => {
        const s = new MockSocket()
        sockets.push(s)
        return s
      },
    })

    client.onStatusChange((status) => statuses.push(status))
    client.onReconnect(() => {
      reconnectCount += 1
    })

    client.connect()
    sockets[0].emitOpen()
    expect(reconnectCount).toBe(0)

    sockets[0].emitClose()
    expect(client.getStatus()).toBe('reconnecting')

    vi.advanceTimersByTime(999)
    expect(sockets).toHaveLength(1)

    vi.advanceTimersByTime(1)
    expect(sockets).toHaveLength(2)

    sockets[1].emitClose()
    vi.advanceTimersByTime(1999)
    expect(sockets).toHaveLength(2)
    vi.advanceTimersByTime(1)
    expect(sockets).toHaveLength(3)

    sockets[2].emitOpen()
    expect(client.getStatus()).toBe('connected')
    expect(reconnectCount).toBe(1)
    expect(statuses).toContain('reconnecting')
  })

  it('stops reconnecting and notifies onUnauthorized when server returns unauthorized', async () => {
    const sockets: MockSocket[] = []
    const onUnauthorized = vi.fn()

    const client = new ChatWebSocketClient({
      url: 'ws://localhost:8081/ws',
      baseReconnectDelayMs: 500,
      jitterRatio: 0,
      socketFactory: () => {
        const s = new MockSocket()
        sockets.push(s)
        return s
      },
    })

    client.onUnauthorized(onUnauthorized)
    client.connect()
    sockets[0].emitOpen()

    const pending = client.sendMessage({
      chatId: 'chat-1',
      content: 'test',
      idempotencyKey: 'key-unauth',
    })

    sockets[0].emitMessage({
      id: 1,
      operation_type: 'send_message',
      success: false,
      error: 'unauthorized',
    })

    await expect(pending).rejects.toThrow('unauthorized')
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(client.getStatus()).toBe('disconnected')

    vi.advanceTimersByTime(5000)
    expect(sockets).toHaveLength(1)
  })
})
