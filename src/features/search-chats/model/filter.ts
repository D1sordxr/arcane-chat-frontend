import type { ChatPreview } from '@/entities/chat'

export function filterChatPreviews(
  chats: readonly ChatPreview[],
  query: string,
): ChatPreview[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return chats.slice()
  }

  return chats.filter((chat) => {
    if (chat.name.toLowerCase().includes(normalized)) {
      return true
    }
    if (
      chat.participants.some((participant) =>
        participant.username.toLowerCase().includes(normalized),
      )
    ) {
      return true
    }
    if (chat.lastMessage?.content.toLowerCase().includes(normalized)) {
      return true
    }
    return false
  })
}
