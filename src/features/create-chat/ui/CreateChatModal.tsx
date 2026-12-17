import { useMemo, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, Search, Users, X } from 'lucide-react'
import { chatsApi, isApiError, localizeApiErrorMessage } from '@/shared/api'
import { cn } from '@/shared/lib'
import { Button, Input, Modal, Spinner } from '@/shared/ui'
import {
  chatsQueryKey,
  fromRestChatPreview,
  upsertChatPreview,
  type ChatPreview,
} from '@/entities/chat'
import { useSession } from '@/entities/session'
import { UserAvatar, useUsersQuery } from '@/entities/user'

export interface CreateChatModalProps {
  open: boolean
  onClose: () => void
  onCreated?: (chat: ChatPreview) => void
}

export function CreateChatModal({ open, onClose, onCreated }: CreateChatModalProps) {
  const [name, setName] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const queryClient = useQueryClient()
  const { data: currentUser } = useSession()
  const { data: users = [], isLoading: isLoadingUsers, isError: isUsersError } = useUsersQuery(open)

  const selectableUsers = useMemo(() => {
    const others = users.filter((user) => user.id !== currentUser?.id)
    const query = memberSearch.trim().toLowerCase()
    if (!query) {
      return others
    }
    return others.filter(
      (user) =>
        user.username.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query),
    )
  }, [users, currentUser?.id, memberSearch])

  const selectedUsers = useMemo(
    () => users.filter((user) => selectedIds.includes(user.id)),
    [users, selectedIds],
  )

  const resetAndClose = () => {
    setName('')
    setMemberSearch('')
    setSelectedIds([])
    setFieldErrors({})
    setFormError(null)
    onClose()
  }

  const toggleMember = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    )
    if (fieldErrors.member_ids) {
      setFieldErrors((prev) => ({ ...prev, member_ids: '' }))
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    const trimmedName = name.trim()
    const nextErrors: Record<string, string> = {}
    if (!trimmedName) {
      nextErrors.name = 'Введите название чата'
    } else if (trimmedName.length > 128) {
      nextErrors.name = 'Максимум 128 символов'
    }

    if (selectedIds.length === 0) {
      nextErrors.member_ids = 'Выберите хотя бы одного участника'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      const response = await chatsApi.createChat({
        name: trimmedName,
        member_ids: selectedIds,
      })
      const createdChat = fromRestChatPreview(response.chat)
      queryClient.setQueryData<ChatPreview[]>(chatsQueryKey, (existing) =>
        upsertChatPreview(existing, createdChat),
      )
      resetAndClose()
      onCreated?.(createdChat)
    } catch (error) {
      if (isApiError(error)) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors(error.fieldErrors)
        }
        setFormError(localizeApiErrorMessage(error))
      } else {
        setFormError('Не удалось создать чат')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title="Новый чат"
      subtitle="Вы будете добавлены в чат автоматически"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl bg-tg-danger/12 border border-tg-danger/35 px-3.5 py-2.5 text-xs text-tg-danger"
          >
            {formError}
          </div>
        )}

        <Input
          id="create-chat-name"
          label="Название чата"
          placeholder="Например: Команда разработки"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (fieldErrors.name) {
              setFieldErrors((prev) => ({ ...prev, name: '' }))
            }
          }}
          error={fieldErrors.name}
          maxLength={128}
          autoFocus
        />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-tg-secondary">
              Участники ({selectedIds.length})
            </span>
          </div>

          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto py-0.5">
              {selectedUsers.map((user) => (
                <span
                  key={user.id}
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-2 py-1 rounded-full bg-tg-accent/18 text-tg-primary text-xs font-medium"
                >
                  <UserAvatar userId={user.id} username={user.username} size="xs" className="h-5 w-5 text-[10px]" />
                  <span className="max-w-[130px] truncate">{user.username}</span>
                  <button
                    type="button"
                    onClick={() => toggleMember(user.id)}
                    aria-label={`Удалить ${user.username}`}
                    className="text-tg-secondary hover:text-tg-primary cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <Input
            id="create-chat-member-search"
            placeholder="Поиск пользователей..."
            value={memberSearch}
            onChange={(event) => setMemberSearch(event.target.value)}
            leftSlot={<Search className="h-4 w-4" />}
          />

          <div className="h-52 overflow-y-auto rounded-xl border border-tg-border bg-tg-surface p-1.5">
            {isLoadingUsers ? (
              <div className="h-full flex items-center justify-center text-tg-secondary">
                <Spinner size="md" />
              </div>
            ) : isUsersError ? (
              <div className="h-full flex items-center justify-center text-xs text-tg-danger px-4 text-center">
                Не удалось загрузить список пользователей
              </div>
            ) : selectableUsers.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-tg-muted px-4 text-center">
                <Users className="h-5 w-5 opacity-60" />
                <span>Пользователи не найдены</span>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {selectableUsers.map((user) => {
                  const isSelected = selectedIds.includes(user.id)
                  return (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => toggleMember(user.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer',
                        isSelected ? 'bg-tg-accent/15' : 'hover:bg-tg-hover',
                      )}
                    >
                      <UserAvatar userId={user.id} username={user.username} size="sm" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-tg-primary truncate">
                          {user.username}
                        </div>
                        <div className="text-xs text-tg-muted truncate">{user.email}</div>
                      </div>
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-colors',
                          isSelected
                            ? 'bg-tg-accent border-tg-accent text-white'
                            : 'border-tg-muted/50',
                        )}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {fieldErrors.member_ids && (
            <p role="alert" className="text-xs text-tg-danger">
              {fieldErrors.member_ids}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={resetAndClose}>
            Отмена
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Создать чат
          </Button>
        </div>
      </form>
    </Modal>
  )
}
