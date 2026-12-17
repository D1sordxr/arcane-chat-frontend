import { create } from 'zustand'

interface ChatUiState {
  activeChatId: string | null
  unreadByChatId: Record<string, number>
  readChatIds: Record<string, boolean>
  isInfoDrawerOpen: boolean
  setActiveChatId: (chatId: string | null) => void
  incrementUnread: (chatId: string) => void
  markChatRead: (chatId: string) => void
  toggleInfoDrawer: () => void
  setInfoDrawerOpen: (open: boolean) => void
  reset: () => void
}

export const useChatStateStore = create<ChatUiState>((set) => ({
  activeChatId: null,
  unreadByChatId: {},
  readChatIds: {},
  isInfoDrawerOpen: false,

  setActiveChatId: (chatId) =>
    set((state) => {
      if (!chatId) {
        return { activeChatId: null, isInfoDrawerOpen: false }
      }
      return {
        activeChatId: chatId,
        unreadByChatId: {
          ...state.unreadByChatId,
          [chatId]: 0,
        },
        readChatIds: {
          ...state.readChatIds,
          [chatId]: true,
        },
      }
    }),

  incrementUnread: (chatId) =>
    set((state) => ({
      unreadByChatId: {
        ...state.unreadByChatId,
        [chatId]: (state.unreadByChatId[chatId] ?? 0) + 1,
      },
    })),

  markChatRead: (chatId) =>
    set((state) => ({
      unreadByChatId: {
        ...state.unreadByChatId,
        [chatId]: 0,
      },
      readChatIds: {
        ...state.readChatIds,
        [chatId]: true,
      },
    })),

  toggleInfoDrawer: () =>
    set((state) => ({ isInfoDrawerOpen: !state.isInfoDrawerOpen })),

  setInfoDrawerOpen: (open) => set({ isInfoDrawerOpen: open }),

  reset: () =>
    set({
      activeChatId: null,
      unreadByChatId: {},
      readChatIds: {},
      isInfoDrawerOpen: false,
    }),
}))
