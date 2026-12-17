import type { RestMessage, RestMessageType } from '@/shared/api'
import type { WsMessage } from '@/shared/ws'
import type { Message, MessageType } from './types'

export function mapRestMessageType(raw: RestMessageType | string | undefined): MessageType {
  switch (raw) {
    case 'MESSAGE_TYPE_VOICE':
      return 'voice'
    case 'MESSAGE_TYPE_VIDEO':
      return 'video'
    case 'MESSAGE_TYPE_FILE':
      return 'file'
    case 'MESSAGE_TYPE_TEXT':
    case 'MESSAGE_TYPE_UNSPECIFIED':
    default:
      return 'text'
  }
}

export function mapWsMessageType(raw: string | undefined): MessageType {
  switch (raw) {
    case 'voice':
    case 'MESSAGE_TYPE_VOICE':
      return 'voice'
    case 'video':
    case 'MESSAGE_TYPE_VIDEO':
      return 'video'
    case 'file':
    case 'MESSAGE_TYPE_FILE':
      return 'file'
    case 'text':
    case 'MESSAGE_TYPE_TEXT':
    default:
      return 'text'
  }
}

export function fromRestMessage(raw: RestMessage): Message {
  return {
    id: String(raw.message_id),
    chatId: raw.chat_id,
    senderId: raw.sender_id,
    type: mapRestMessageType(raw.type),
    content: raw.content ?? '',
    voice: raw.voice
      ? {
          objectKey: raw.voice.object_key,
          durationSeconds: raw.voice.duration_seconds,
          waveform: raw.voice.waveform ?? '',
        }
      : null,
    isEdited: Boolean(raw.is_edited),
    createdAt: raw.created_at,
    status: 'sent',
  }
}

export function fromWsMessage(raw: WsMessage): Message {
  const inferredType = raw.type
    ? mapWsMessageType(raw.type)
    : raw.voice
      ? 'voice'
      : 'text'

  return {
    id: String(raw.id),
    chatId: raw.chat_id,
    senderId: raw.user_id,
    type: inferredType,
    content: raw.content ?? '',
    voice: raw.voice
      ? {
          objectKey: raw.voice.object_key,
          durationSeconds: raw.voice.duration_seconds,
          waveform: raw.voice.waveform ?? '',
        }
      : null,
    isEdited: Boolean(raw.is_edited),
    createdAt: raw.timestamp,
    status: 'sent',
  }
}

export function createOptimisticTextMessage(params: {
  clientId: string
  chatId: string
  senderId: string
  content: string
  createdAt?: string
}): Message {
  return {
    id: `pending:${params.clientId}`,
    clientId: params.clientId,
    chatId: params.chatId,
    senderId: params.senderId,
    type: 'text',
    content: params.content,
    voice: null,
    isEdited: false,
    createdAt: params.createdAt ?? new Date().toISOString(),
    status: 'sending',
  }
}
