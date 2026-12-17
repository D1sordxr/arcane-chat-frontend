import { describe, expect, it } from 'vitest'
import { createOptimisticTextMessage } from './mappers'
import { mergeChatMessages, upsertMessageInInfiniteData } from './merge'
import type { Message, MessagesPage } from './types'

function makeMessage(id: string, createdAt: string, content = `msg-${id}`): Message {
  return {
    id,
    chatId: 'chat-1',
    senderId: 'user-1',
    type: 'text',
    content,
    voice: null,
    isEdited: false,
    createdAt,
    status: 'sent',
  }
}

describe('entities/message/model/merge', () => {
  it('merges DESC REST pages into chronological ASC order and deduplicates overlapping ids', () => {
    const newestPage: MessagesPage = {
      messages: [
        makeMessage('12', '2026-12-17T01:12:00Z'),
        makeMessage('11', '2026-12-17T01:11:00Z'),
        makeMessage('10', '2026-12-17T01:10:00Z'),
      ],
      nextCursor: '10',
      hasMore: true,
    }
    const olderPage: MessagesPage = {
      messages: [
        makeMessage('10', '2026-12-17T01:10:00Z'),
        makeMessage('9', '2026-12-17T01:09:00Z'),
        makeMessage('8', '2026-12-17T01:08:00Z'),
      ],
      nextCursor: '0',
      hasMore: false,
    }

    const merged = mergeChatMessages([newestPage, olderPage])
    expect(merged.map((m) => m.id)).toEqual(['8', '9', '10', '11', '12'])
  })

  it('appends optimistic pending messages after server messages in timestamp order', () => {
    const page: MessagesPage = {
      messages: [
        makeMessage('10', '2026-12-17T01:10:00Z'),
        makeMessage('9', '2026-12-17T01:09:00Z'),
      ],
      nextCursor: '0',
      hasMore: false,
    }
    const pending = createOptimisticTextMessage({
      clientId: 'temp-1',
      chatId: 'chat-1',
      senderId: 'user-1',
      content: 'sending...',
      createdAt: '2026-12-17T01:11:00Z',
    })

    const merged = mergeChatMessages([page], [pending])
    expect(merged.map((m) => m.id)).toEqual(['9', '10', 'pending:temp-1'])
  })

  it('deduplicates ACK and broadcast upserts in React Query infinite data', () => {
    const initial = {
      pages: [
        {
          messages: [makeMessage('10', '2026-12-17T01:10:00Z')],
          nextCursor: '0',
          hasMore: false,
        },
      ],
      pageParams: ['0'],
    }

    const ackMsg = makeMessage('11', '2026-12-17T01:11:00Z', 'hello')
    const afterAck = upsertMessageInInfiniteData(initial, ackMsg)
    expect(afterAck.pages[0].messages.map((m) => m.id)).toEqual(['11', '10'])

    const afterBroadcast = upsertMessageInInfiniteData(afterAck, ackMsg)
    expect(afterBroadcast.pages[0].messages.map((m) => m.id)).toEqual(['11', '10'])

    const edited = { ...ackMsg, content: 'hello edited', isEdited: true }
    const afterEdit = upsertMessageInInfiniteData(afterBroadcast, edited)
    expect(afterEdit.pages[0].messages[0].content).toBe('hello edited')
    expect(afterEdit.pages[0].messages[0].isEdited).toBe(true)
  })
})
