export type ChatLastMessageType = 'text' | 'voice' | 'video' | 'file'

export interface ChatParticipant {
  id: string
  username: string
  avatarUrl: string
}

export interface ChatLastMessageVoice {
  objectKey: string
  durationSeconds: number
  waveform: string
}

export interface ChatLastMessage {
  id: string
  chatId: string
  senderId: string
  type: ChatLastMessageType
  content: string
  voice: ChatLastMessageVoice | null
  isEdited: boolean
  createdAt: string
}

export interface ChatPreview {
  id: string
  name: string
  lastMessage: ChatLastMessage | null
  unreadCount: number
  avatarUrl: string
  participants: ChatParticipant[]
}
