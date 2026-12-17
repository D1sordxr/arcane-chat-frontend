export type MessageType = 'text' | 'voice' | 'video' | 'file'

export type MessageDeliveryStatus = 'sending' | 'sent' | 'failed'

export interface VoiceAttachment {
  objectKey: string
  durationSeconds: number
  waveform: string
}

export interface Message {
  id: string
  clientId?: string
  chatId: string
  senderId: string
  type: MessageType
  content: string
  voice: VoiceAttachment | null
  isEdited: boolean
  createdAt: string
  status: MessageDeliveryStatus
  error?: string
}

export interface MessagesPage {
  messages: Message[]
  nextCursor: string
  hasMore: boolean
}
