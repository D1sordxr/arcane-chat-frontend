import { useState } from 'react'
import { UserPlus, Users, X } from 'lucide-react'
import { cn, formatParticipantsCount } from '@/shared/lib'
import { Avatar, Button } from '@/shared/ui'
import type { ChatPreview } from '@/entities/chat'
import { useSession } from '@/entities/session'
import { UserAvatar } from '@/entities/user'
import { AddMemberModal } from '@/features/add-member'

export interface ChatInfoDrawerProps {
  chat: ChatPreview | null
  open: boolean
  onClose: () => void
}

export function ChatInfoDrawer({ chat, open, onClose }: ChatInfoDrawerProps) {
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const { data: currentUser } = useSession()

  if (!open || !chat) {
    return null
  }

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/45 lg:hidden animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Информация о чате"
        className={cn(
          'fixed inset-y-0 right-0 z-40 w-[320px] max-w-[88vw] lg:static lg:z-auto lg:w-[320px] shrink-0 flex flex-col bg-tg-surface border-l border-tg-border shadow-2xl lg:shadow-none',
        )}
      >
        <header className="h-14 shrink-0 px-4 border-b border-tg-border flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold text-tg-primary">Информация</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Закрыть панель информации"
          >
            <X className="h-[18px] w-[18px]" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="flex flex-col items-center text-center px-5 py-6 border-b border-tg-border">
            <Avatar
              seed={chat.id}
              name={chat.name}
              src={chat.avatarUrl || undefined}
              size="xl"
            />
            <h3 className="mt-3.5 text-lg font-semibold text-tg-primary break-words max-w-full">
              {chat.name}
            </h3>
            <p className="mt-0.5 text-xs text-tg-secondary">
              {formatParticipantsCount(chat.participants.length)}
            </p>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsAddMemberOpen(true)}
              className="mt-4 w-full"
            >
              <UserPlus className="h-4 w-4 text-tg-accent" />
              Добавить участника
            </Button>
          </div>

          <div className="px-3 py-3">
            <div className="flex items-center gap-2 px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-tg-secondary">
              <Users className="h-3.5 w-3.5" />
              <span>Участники</span>
            </div>

            <div className="flex flex-col gap-0.5">
              {chat.participants.map((participant) => {
                const isSelf = participant.id === currentUser?.id
                return (
                  <div
                    key={participant.id}
                    className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-tg-hover/60 transition-colors"
                  >
                    <UserAvatar
                      userId={participant.id}
                      username={participant.username}
                      avatarUrl={participant.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium text-tg-primary truncate">
                          {participant.username}
                        </span>
                        {isSelf && (
                          <span className="text-[11px] font-medium text-tg-accent shrink-0">
                            (вы)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </aside>

      <AddMemberModal
        open={isAddMemberOpen}
        chat={chat}
        onClose={() => setIsAddMemberOpen(false)}
      />
    </>
  )
}
