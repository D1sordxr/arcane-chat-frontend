import type { ChatLastMessage, ChatPreview } from './types'

function chatSortTimestamp(chat: ChatPreview): number {
  if (!chat.lastMessage) {
    return 0
  }
  const parsed = Date.parse(chat.lastMessage.createdAt)
  return Number.isNaN(parsed) ? 0 : parsed
}

export function sortChatPreviews(chats: readonly ChatPreview[]): ChatPreview[] {
  return chats.slice().sort((a, b) => {
    const timeDiff = chatSortTimestamp(b) - chatSortTimestamp(a)
    if (timeDiff !== 0) {
      return timeDiff
    }
    return a.id.localeCompare(b.id)
  })
}

export function applyMessageToChatList(
  chats: readonly ChatPreview[] | undefined,
  message: ChatLastMessage,
): { chats: ChatPreview[]; chatFound: boolean } {
  if (!chats || chats.length === 0) {
    return { chats: [], chatFound: false }
  }

  let foundIndex = -1
  for (let i = 0; i < chats.length; i += 1) {
    if (chats[i].id === message.chatId) {
      foundIndex = i
      break
    }
  }

  if (foundIndex === -1) {
    return { chats: chats.slice(), chatFound: false }
  }

  const target = chats[foundIndex]
  const currentLastId = target.lastMessage?.id
  if (currentLastId === message.id && !message.isEdited) {
    return { chats: chats.slice(), chatFound: true }
  }

  const updatedChat: ChatPreview = {
    ...target,
    lastMessage: message,
  }

  const remaining = chats.filter((_, index) => index !== foundIndex)
  return {
    chats: [updatedChat, ...remaining],
    chatFound: true,
  }
}

export function upsertChatPreview(
  chats: readonly ChatPreview[] | undefined,
  chat: ChatPreview,
): ChatPreview[] {
  if (!chats || chats.length === 0) {
    return [chat]
  }
  const existingIndex = chats.findIndex((item) => item.id === chat.id)
  if (existingIndex === -1) {
    return [chat, ...chats]
  }
  const next = chats.slice()
  next[existingIndex] = chat
  return next
}
