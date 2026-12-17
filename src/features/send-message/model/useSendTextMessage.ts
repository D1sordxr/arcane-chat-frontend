import { useCallback } from 'react'
import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { generateUuid } from '@/shared/lib'
import { wsClient } from '@/shared/ws'
import {
  applyMessageToChatList,
  chatsQueryKey,
  type ChatPreview,
} from '@/entities/chat'
import {
  createOptimisticTextMessage,
  fromWsMessage,
  messagesQueryKey,
  upsertMessageInInfiniteData,
  usePendingMessagesStore,
  type Message,
  type MessagesPage,
} from '@/entities/message'
import { useSession } from '@/entities/session'

export function useSendTextMessage(chatId: string) {
  const queryClient = useQueryClient()
  const { data: currentUser } = useSession()

  const dispatchWithKey = useCallback(
    async (content: string, idempotencyKey: string) => {
      try {
        const ack = await wsClient.sendMessage({
          chatId,
          content,
          idempotencyKey,
        })
        const confirmed = fromWsMessage(ack)
        usePendingMessagesStore.getState().removePending(chatId, idempotencyKey)

        queryClient.setQueryData<InfiniteData<MessagesPage, string>>(
          messagesQueryKey(chatId),
          (existing) => upsertMessageInInfiniteData(existing, confirmed),
        )

        queryClient.setQueryData<ChatPreview[]>(chatsQueryKey, (existing) => {
          const result = applyMessageToChatList(existing, confirmed)
          return result.chats
        })
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Не удалось отправить сообщение'
        usePendingMessagesStore.getState().markFailed(chatId, idempotencyKey, message)
      }
    },
    [chatId, queryClient],
  )

  const sendText = useCallback(
    (rawContent: string): boolean => {
      const content = rawContent.trim()
      if (!content || !currentUser) {
        return false
      }
      if (content.length > 4096) {
        return false
      }

      const idempotencyKey = generateUuid()
      const optimistic = createOptimisticTextMessage({
        clientId: idempotencyKey,
        chatId,
        senderId: currentUser.id,
        content,
      })

      usePendingMessagesStore.getState().addPending(optimistic)
      void dispatchWithKey(content, idempotencyKey)
      return true
    },
    [chatId, currentUser, dispatchWithKey],
  )

  const retryMessage = useCallback(
    (failedMessage: Message) => {
      if (!failedMessage.clientId || failedMessage.type !== 'text') {
        return
      }
      usePendingMessagesStore
        .getState()
        .markSending(failedMessage.chatId, failedMessage.clientId)
      void dispatchWithKey(failedMessage.content, failedMessage.clientId)
    },
    [dispatchWithKey],
  )

  return { sendText, retryMessage }
}
