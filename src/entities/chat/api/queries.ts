import { useQuery } from '@tanstack/react-query'
import { chatsApi } from '@/shared/api'
import { fromRestChatPreview } from '../model/mappers'
import type { ChatPreview } from '../model/types'

export const chatsQueryKey = ['chats'] as const

export function useChatsQuery(enabled = true) {
  return useQuery<ChatPreview[]>({
    queryKey: chatsQueryKey,
    enabled,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const response = await chatsApi.listChatPreviews(signal)
      return (response.chats ?? []).map(fromRestChatPreview)
    },
  })
}
