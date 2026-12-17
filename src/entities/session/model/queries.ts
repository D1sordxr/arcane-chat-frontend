import { useQuery } from '@tanstack/react-query'
import { authApi, isApiError } from '@/shared/api'

export interface SessionUser {
  id: string
  username: string
  email: string
  createdAt: string
}

export const sessionQueryKey = ['session', 'me'] as const

export function useSession() {
  return useQuery<SessionUser | null>({
    queryKey: sessionQueryKey,
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: async ({ signal }) => {
      try {
        const response = await authApi.getCurrentUser({
          skipAuthHandler: true,
          signal,
        })
        if (!response.user) {
          return null
        }
        return {
          id: response.user.user_id,
          username: response.user.username,
          email: response.user.email,
          createdAt: response.user.created_at,
        }
      } catch (error) {
        if (isApiError(error) && error.status === 401) {
          return null
        }
        throw error
      }
    },
  })
}
