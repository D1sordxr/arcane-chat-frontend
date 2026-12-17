import { describe, expect, it } from 'vitest'
import { applyMessageToChatList, sortChatPreviews } from './sort'
import type { ChatLastMessage, ChatPreview } from './types'

function makeChat(id: string, createdAt?: string): ChatPreview {
  return {
    id,
    name: `Chat ${id}`,
    unreadCount: 0,
    avatarUrl: '',
    participants: [],
    lastMessage: createdAt
      ? {
          id: '1',
          chatId: id,
          senderId: 'user-1',
          type: 'text',
          content: 'hi',
          voice: null,
          isEdited: false,
          createdAt,
        }
      : null,
  }
}

describe('entities/chat/model/sort', () => {
  it('sorts chats by lastMessage timestamp descending', () => {
    const chats = [
      makeChat('c1', '2026-12-17T01:00:00Z'),
      makeChat('c2', '2026-12-17T03:00:00Z'),
      makeChat('c3'),
    ]

    expect(sortChatPreviews(chats).map((c) => c.id)).toEqual(['c2', 'c1', 'c3'])
  })

  it('updates lastMessage and bumps chat to top of list', () => {
    const chats = [
      makeChat('c1', '2026-12-17T02:00:00Z'),
      makeChat('c2', '2026-12-17T01:00:00Z'),
    ]
    const incoming: ChatLastMessage = {
      id: '99',
      chatId: 'c2',
      senderId: 'user-2',
      type: 'text',
      content: 'latest',
      voice: null,
      isEdited: false,
      createdAt: '2026-12-17T04:00:00Z',
    }

    const result = applyMessageToChatList(chats, incoming)
    expect(result.chatFound).toBe(true)
    expect(result.chats.map((c) => c.id)).toEqual(['c2', 'c1'])
    expect(result.chats[0].lastMessage?.content).toBe('latest')
  })

  it('reports chatFound false when message belongs to unknown chat', () => {
    const chats = [makeChat('c1', '2026-12-17T02:00:00Z')]
    const incoming: ChatLastMessage = {
      id: '100',
      chatId: 'new-chat',
      senderId: 'user-2',
      type: 'text',
      content: 'welcome',
      voice: null,
      isEdited: false,
      createdAt: '2026-12-17T04:00:00Z',
    }

    const result = applyMessageToChatList(chats, incoming)
    expect(result.chatFound).toBe(false)
    expect(result.chats.map((c) => c.id)).toEqual(['c1'])
  })
})
