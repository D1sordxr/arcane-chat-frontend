import type { RestChatPreview, RestMessageType } from '@/shared/api'
import type { ChatLastMessageType, ChatPreview } from './types'

function mapLastMessageType(raw: RestMessageType | string | undefined): ChatLastMessageType {
  switch (raw) {
    case 'MESSAGE_TYPE_VOICE':
      return 'voice'
    case 'MESSAGE_TYPE_VIDEO':
      return 'video'
    case 'MESSAGE_TYPE_FILE':
      return 'file'
    default:
      return 'text'
  }
}

export function fromRestChatPreview(raw: RestChatPreview): ChatPreview {
  return {
    id: raw.chat_id,
    name: raw.name,
    unreadCount: raw.unread_count ?? 0,
    avatarUrl: raw.avatar_url ?? '',
    participants: (raw.participants ?? []).map((participant) => ({
      id: participant.user_id,
      username: participant.username,
      avatarUrl: participant.avatar_url ?? '',
    })),
    lastMessage: raw.last_message
      ? {
          id: String(raw.last_message.message_id),
          chatId: raw.last_message.chat_id || raw.chat_id,
          senderId: raw.last_message.sender_id,
          type: mapLastMessageType(raw.last_message.type),
          content: raw.last_message.content ?? '',
          voice: raw.last_message.voice
            ? {
                objectKey: raw.last_message.voice.object_key,
                durationSeconds: raw.last_message.voice.duration_seconds,
                waveform: raw.last_message.voice.waveform ?? '',
              }
            : null,
          isEdited: Boolean(raw.last_message.is_edited),
          createdAt: raw.last_message.created_at,
        }
      : null,
  }
}
