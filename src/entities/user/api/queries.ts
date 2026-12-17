import { useQuery } from '@tanstack/react-query'
import { usersApi } from '@/shared/api'
import { fromRestUser } from '../model/mappers'
import type { User } from '../model/types'

export const usersQueryKey = ['users'] as const

export function useUsersQuery(enabled = true) {
  return useQuery<User[]>({
    queryKey: usersQueryKey,
    enabled,
    staleTime: 60_000,
    queryFn: async ({ signal }) => {
      const response = await usersApi.listUsers(signal)
      return (response.users ?? []).map(fromRestUser)
    },
  })
}
