export type WsConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'

export interface WsSendMessageBody {
  chat_id: string
  content: string
  idempotency_key: string
}

export interface WsOutgoingRequest {
  id: number
  operation: 'send_message'
  body: WsSendMessageBody
}

export interface WsVoice {
  object_key: string
  duration_seconds: number
  waveform?: string
}

export interface WsMessage {
  id: number | string
  user_id: string
  chat_id: string
  type?: 'text' | 'voice' | 'video' | 'file' | string
  content?: string
  voice?: WsVoice | null
  is_edited?: boolean
  timestamp: string
}

export interface WsResponse {
  id?: number
  operation_type: 'send_message' | 'broadcast' | string
  success: boolean
  data?: WsMessage
  error?: string
}

export interface SocketLike {
  readonly readyState: number
  onopen: ((event: Event) => void) | null
  onmessage: ((event: MessageEvent) => void) | null
  onerror: ((event: Event) => void) | null
  onclose: ((event: CloseEvent) => void) | null
  send(data: string): void
  close(code?: number, reason?: string): void
}

export type WebSocketFactory = (url: string) => SocketLike
