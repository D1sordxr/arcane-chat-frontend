import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Search, UserPlus, Users } from 'lucide-react'
import { chatsApi, isApiError, localizeApiErrorMessage } from '@/shared/api'
import { Button, Input, Modal, Spinner } from '@/shared/ui'
import { chatsQueryKey, type ChatPreview } from '@/entities/chat'
import { UserAvatar, useUsersQuery } from '@/entities/user'

export interface AddMemberModalProps {
  open: boolean
  chat: ChatPreview
  onClose: () => void
}

export function AddMemberModal({ open, chat, onClose }: AddMemberModalProps) {
  const [search, setSearch] = useState('')
  const [addingUserId, setAddingUserId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const queryClient = useQueryClient()
  const { data: users = [], isLoading, isError } = useUsersQuery(open)

  const existingIds = useMemo(
    () => new Set(chat.participants.map((participant) => participant.id)),
    [chat.participants],
  )

  const availableUsers = useMemo(() => {
    const candidates = users.filter((user) => !existingIds.has(user.id))
    const query = search.trim().toLowerCase()
    if (!query) {
      return candidates
    }
    return candidates.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query),
    )
  }, [users, existingIds, search])

  const handleClose = () => {
    setSearch('')
    setErrorMessage(null)
    onClose()
  }

  const handleAdd = async (userId: string) => {
    setErrorMessage(null)
    setAddingUserId(userId)
    try {
      await chatsApi.addMember(chat.id, { user_id: userId })
      await queryClient.invalidateQueries({ queryKey: chatsQueryKey })
      handleClose()
    } catch (error) {
      if (isApiError(error)) {
        setErrorMessage(localizeApiErrorMessage(error))
      } else {
        setErrorMessage('Не удалось добавить участника')
      }
    } finally {
      setAddingUserId(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Добавить участника"
      subtitle={chat.name}
    >
      <div className="flex flex-col gap-3">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-tg-danger/12 border border-tg-danger/35 px-3.5 py-2.5 text-xs text-tg-danger"
          >
            {errorMessage}
          </div>
        )}

        <Input
          id="add-member-search"
          placeholder="Найти пользователя..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          leftSlot={<Search className="h-4 w-4" />}
          autoFocus
        />

        <div className="h-64 overflow-y-auto rounded-xl border border-tg-border bg-tg-surface p-1.5">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-tg-secondary">
              <Spinner size="md" />
            </div>
          ) : isError ? (
            <div className="h-full flex items-center justify-center text-xs text-tg-danger px-4 text-center">
              Не удалось загрузить пользователей
            </div>
          ) : availableUsers.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-tg-muted px-4 text-center">
              <Users className="h-5 w-5 opacity-60" />
              <span>Нет доступных пользователей для добавления</span>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {availableUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-tg-hover transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar userId={user.id} username={user.username} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-tg-primary truncate">
                        {user.username}
                      </div>
                      <div className="text-xs text-tg-muted truncate">{user.email}</div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={addingUserId === user.id}
                    disabled={addingUserId !== null && addingUserId !== user.id}
                    onClick={() => handleAdd(user.id)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Добавить
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
