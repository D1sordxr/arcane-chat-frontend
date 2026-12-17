import { useInfiniteQuery } from '@tanstack/react-query'
import { messagesApi } from '@/shared/api'
import { fromRestMessage } from '../model/mappers'
import type { MessagesPage } from '../model/types'

export const MESSAGES_PAGE_SIZE = 50

export function messagesQueryKey(chatId: string) {
  return ['messages', chatId] as const
}

export function useChatMessagesQuery(chatId: string | null) {
  return useInfiniteQuery<
    MessagesPage,
    Error,
    { pages: MessagesPage[]; pageParams: string[] },
    ReturnType<typeof messagesQueryKey>,
    string
  >({
    queryKey: messagesQueryKey(chatId ?? ''),
    enabled: Boolean(chatId),
    initialPageParam: '0',
    staleTime: 30_000,
    queryFn: async ({ pageParam, signal }) => {
      const response = await messagesApi.listMessages(
        chatId ?? '',
        {
          limit: MESSAGES_PAGE_SIZE,
          cursor: pageParam,
        },
        signal,
      )
      return {
        messages: (response.messages ?? []).map(fromRestMessage),
        nextCursor: response.page?.next_cursor ?? '0',
        hasMore: Boolean(response.page?.has_more),
      }
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || !lastPage.nextCursor || lastPage.nextCursor === '0') {
        return undefined
      }
      return lastPage.nextCursor
    },
  })
}
