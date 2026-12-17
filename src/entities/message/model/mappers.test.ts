import { describe, expect, it } from 'vitest'
import type { RestMessage } from '@/shared/api'
import type { WsMessage } from '@/shared/ws'
import { fromRestMessage, fromWsMessage } from './mappers'

describe('entities/message/model/mappers', () => {
  it('maps REST text message with int64 string message_id and proto enum type', () => {
    const raw: RestMessage = {
      message_id: '1042',
      chat_id: 'chat-uuid',
      sender_id: 'user-uuid',
      type: 'MESSAGE_TYPE_TEXT',
      content: 'Привет!',
      voice: null,
      is_edited: true,
      created_at: '2026-12-17T01:15:00Z',
    }

    expect(fromRestMessage(raw)).toEqual({
      id: '1042',
      chatId: 'chat-uuid',
      senderId: 'user-uuid',
      type: 'text',
      content: 'Привет!',
      voice: null,
      isEdited: true,
      createdAt: '2026-12-17T01:15:00Z',
      status: 'sent',
    })
  })

  it('maps REST voice message preserving waveform and duration', () => {
    const raw: RestMessage = {
      message_id: '2001',
      chat_id: 'chat-uuid',
      sender_id: 'user-uuid',
      type: 'MESSAGE_TYPE_VOICE',
      content: '',
      voice: {
        object_key: 'voices/chat-uuid/clip.webm',
        duration_seconds: 14,
        waveform: 'AQIDBA==',
      },
      is_edited: false,
      created_at: '2026-12-17T01:16:00Z',
    }

    expect(fromRestMessage(raw)).toEqual({
      id: '2001',
      chatId: 'chat-uuid',
      senderId: 'user-uuid',
      type: 'voice',
      content: '',
      voice: {
        objectKey: 'voices/chat-uuid/clip.webm',
        durationSeconds: 14,
        waveform: 'AQIDBA==',
      },
      isEdited: false,
      createdAt: '2026-12-17T01:16:00Z',
      status: 'sent',
    })
  })

  it('normalizes WS message with numeric id, user_id, short type, and timestamp to same model', () => {
    const raw: WsMessage = {
      id: 1042,
      user_id: 'user-uuid',
      chat_id: 'chat-uuid',
      type: 'text',
      content: 'Привет!',
      is_edited: true,
      timestamp: '2026-12-17T01:15:00Z',
    }

    expect(fromWsMessage(raw)).toEqual({
      id: '1042',
      chatId: 'chat-uuid',
      senderId: 'user-uuid',
      type: 'text',
      content: 'Привет!',
      voice: null,
      isEdited: true,
      createdAt: '2026-12-17T01:15:00Z',
      status: 'sent',
    })
  })

  it('infers voice type from WS payload when type is omitted but voice is present', () => {
    const raw: WsMessage = {
      id: 2002,
      user_id: 'user-uuid',
      chat_id: 'chat-uuid',
      voice: {
        object_key: 'voices/1.ogg',
        duration_seconds: 5,
      },
      timestamp: '2026-12-17T01:18:00Z',
    }

    const mapped = fromWsMessage(raw)
    expect(mapped.type).toBe('voice')
    expect(mapped.voice).toEqual({
      objectKey: 'voices/1.ogg',
      durationSeconds: 5,
      waveform: '',
    })
  })
})
