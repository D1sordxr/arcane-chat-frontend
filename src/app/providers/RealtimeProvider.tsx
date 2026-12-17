import { useCallback, useEffect, type ReactNode } from 'react'
import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { setUnauthorizedHandler } from '@/shared/api'
import { clearVoiceBlobCache } from '@/shared/lib'
import { useWsStatusStore, wsClient } from '@/shared/ws'
import {
  applyMessageToChatList,
  chatsQueryKey,
  useChatStateStore,
  type ChatPreview,
} from '@/entities/chat'
import {
  fromWsMessage,
  messagesQueryKey,
  upsertMessageInInfiniteData,
  usePendingMessagesStore,
  type MessagesPage,
} from '@/entities/message'
import { sessionQueryKey, useSession } from '@/entities/session'

export interface RealtimeProviderProps {
  children: ReactNode
}

export function RealtimeProvider({ children }: RealtimeProviderProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { data: currentUser } = useSession()

  const handleUnauthorized = useCallback(() => {
    wsClient.disconnect()
    clearVoiceBlobCache()
    usePendingMessagesStore.getState().clearAll()
    useChatStateStore.getState().reset()
    useWsStatusStore.getState().setStatus('idle')
    queryClient.setQueryData(sessionQueryKey, null)
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== sessionQueryKey[0],
    })
    navigate('/login', { replace: true })
  }, [queryClient, navigate])

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized)
    const unsubscribeUnauthorized = wsClient.onUnauthorized(handleUnauthorized)
    return () => {
      setUnauthorizedHandler(null)
      unsubscribeUnauthorized()
    }
  }, [handleUnauthorized])

  useEffect(() => {
    const unsubscribeStatus = wsClient.onStatusChange((status) => {
      useWsStatusStore.getState().setStatus(status)
    })

    if (!currentUser) {
      wsClient.disconnect()
      useWsStatusStore.getState().setStatus('idle')
      return () => {
        unsubscribeStatus()
      }
    }

    const unsubscribeBroadcast = wsClient.onBroadcast((rawMessage) => {
      const message = fromWsMessage(rawMessage)
      const existingMessages = queryClient.getQueryData<InfiniteData<MessagesPage, string>>(
        messagesQueryKey(message.chatId),
      )
      if (existingMessages) {
        queryClient.setQueryData<InfiniteData<MessagesPage, string>>(
          messagesQueryKey(message.chatId),
          (current) => upsertMessageInInfiniteData(current, message),
        )
      }

      let chatFound = false
      queryClient.setQueryData<ChatPreview[]>(chatsQueryKey, (existing) => {
        const result = applyMessageToChatList(existing, message)
        chatFound = result.chatFound
        return result.chats
      })

      if (!chatFound) {
        void queryClient.invalidateQueries({ queryKey: chatsQueryKey })
      }

      const activeChatId = useChatStateStore.getState().activeChatId
      if (message.chatId !== activeChatId && message.senderId !== currentUser.id) {
        useChatStateStore.getState().incrementUnread(message.chatId)
      }
    })

    const unsubscribeReconnect = wsClient.onReconnect(() => {
      void queryClient.invalidateQueries({ queryKey: chatsQueryKey })
      const activeChatId = useChatStateStore.getState().activeChatId
      if (activeChatId) {
        void queryClient.invalidateQueries({ queryKey: messagesQueryKey(activeChatId) })
      }
    })

    wsClient.connect()
    useWsStatusStore.getState().setStatus(wsClient.getStatus())

    return () => {
      unsubscribeStatus()
      unsubscribeBroadcast()
      unsubscribeReconnect()
      wsClient.disconnect()
    }
  }, [currentUser, queryClient])

  return <>{children}</>
}
