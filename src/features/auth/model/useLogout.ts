import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi } from '@/shared/api'
import { clearVoiceBlobCache } from '@/shared/lib'
import { wsClient } from '@/shared/ws'
import { useChatStateStore } from '@/entities/chat'
import { usePendingMessagesStore } from '@/entities/message'
import { sessionQueryKey } from '@/entities/session'

export function useLogout() {
  const [isPending, setIsPending] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const logout = async () => {
    if (isPending) {
      return
    }
    setIsPending(true)
    try {
      await authApi.logout()
    } catch {
      void 0
    } finally {
      wsClient.disconnect()
      clearVoiceBlobCache()
      usePendingMessagesStore.getState().clearAll()
      useChatStateStore.getState().reset()
      queryClient.setQueryData(sessionQueryKey, null)
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== sessionQueryKey[0],
      })
      setIsPending(false)
      navigate('/login', { replace: true })
    }
  }

  return { logout, isPending }
}
