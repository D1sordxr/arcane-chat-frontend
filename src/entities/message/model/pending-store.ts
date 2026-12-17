import { create } from 'zustand'
import type { Message } from './types'

interface PendingMessagesState {
  byChatId: Record<string, Message[]>
  addPending: (message: Message) => void
  removePending: (chatId: string, clientId: string) => void
  markFailed: (chatId: string, clientId: string, error: string) => void
  markSending: (chatId: string, clientId: string) => void
  clearAll: () => void
}

export const usePendingMessagesStore = create<PendingMessagesState>((set) => ({
  byChatId: {},

  addPending: (message) =>
    set((state) => {
      const current = state.byChatId[message.chatId] ?? []
      if (
        message.clientId &&
        current.some((item) => item.clientId === message.clientId)
      ) {
        return state
      }
      return {
        byChatId: {
          ...state.byChatId,
          [message.chatId]: [...current, message],
        },
      }
    }),

  removePending: (chatId, clientId) =>
    set((state) => {
      const current = state.byChatId[chatId]
      if (!current || current.length === 0) {
        return state
      }
      const next = current.filter((item) => item.clientId !== clientId)
      if (next.length === current.length) {
        return state
      }
      return {
        byChatId: {
          ...state.byChatId,
          [chatId]: next,
        },
      }
    }),

  markFailed: (chatId, clientId, error) =>
    set((state) => {
      const current = state.byChatId[chatId]
      if (!current) {
        return state
      }
      return {
        byChatId: {
          ...state.byChatId,
          [chatId]: current.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'failed' as const, error }
              : item,
          ),
        },
      }
    }),

  markSending: (chatId, clientId) =>
    set((state) => {
      const current = state.byChatId[chatId]
      if (!current) {
        return state
      }
      return {
        byChatId: {
          ...state.byChatId,
          [chatId]: current.map((item) =>
            item.clientId === clientId
              ? { ...item, status: 'sending' as const, error: undefined }
              : item,
          ),
        },
      }
    }),

  clearAll: () => set({ byChatId: {} }),
}))
