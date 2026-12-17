import { FileText, Film, Mic } from 'lucide-react'
import { cn, formatChatListTime, formatDuration } from '@/shared/lib'
import { Avatar, Badge } from '@/shared/ui'
import type { ChatPreview } from '../model/types'

export interface ChatListItemProps {
  chat: ChatPreview
  currentUserId: string
  isActive: boolean
  unreadCount: number
  onSelect: (chatId: string) => void
}

export function ChatListItem({
  chat,
  currentUserId,
  isActive,
  unreadCount,
  onSelect,
}: ChatListItemProps) {
  const lastMessage = chat.lastMessage
  const isGroupChat = chat.participants.length > 2

  const senderLabel = (() => {
    if (!lastMessage) {
      return null
    }
    if (lastMessage.senderId === currentUserId) {
      return 'Вы'
    }
    if (!isGroupChat) {
      return null
    }
    const participant = chat.participants.find((item) => item.id === lastMessage.senderId)
    return participant?.username ?? null
  })()

  const timeLabel = lastMessage ? formatChatListTime(lastMessage.createdAt) : ''

  return (
    <button
      type="button"
      onClick={() => onSelect(chat.id)}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors duration-100 cursor-pointer select-none',
        isActive
          ? 'bg-tg-active text-tg-on-active'
          : 'hover:bg-tg-hover text-tg-primary',
      )}
    >
      <Avatar
        seed={chat.id}
        name={chat.name}
        src={chat.avatarUrl || undefined}
        size="lg"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={cn(
              'text-[14.5px] font-medium truncate',
              isActive ? 'text-tg-on-active' : 'text-tg-primary',
            )}
          >
            {chat.name}
          </span>
          {timeLabel && (
            <span
              className={cn(
                'text-[11px] shrink-0 tabular-nums',
                isActive ? 'text-tg-on-active/80' : 'text-tg-muted',
              )}
            >
              {timeLabel}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-0.5">
          <div
            className={cn(
              'flex items-center gap-1 min-w-0 text-[13px] truncate',
              isActive ? 'text-tg-on-active/85' : 'text-tg-secondary',
            )}
          >
            {senderLabel && (
              <span
                className={cn(
                  'shrink-0 font-medium',
                  isActive ? 'text-tg-on-active' : 'text-tg-accent',
                )}
              >
                {senderLabel}:
              </span>
            )}
            {!lastMessage ? (
              <span className={cn('truncate', isActive ? 'text-tg-on-active/70' : 'text-tg-muted')}>
                Нет сообщений
              </span>
            ) : lastMessage.type === 'voice' ? (
              <span className="inline-flex items-center gap-1 truncate">
                <Mic className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Голосовое{' '}
                  {lastMessage.voice
                    ? formatDuration(lastMessage.voice.durationSeconds)
                    : ''}
                </span>
              </span>
            ) : lastMessage.type === 'video' ? (
              <span className="inline-flex items-center gap-1 truncate">
                <Film className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{lastMessage.content || 'Видео'}</span>
              </span>
            ) : lastMessage.type === 'file' ? (
              <span className="inline-flex items-center gap-1 truncate">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{lastMessage.content || 'Файл'}</span>
              </span>
            ) : (
              <span className="truncate">{lastMessage.content}</span>
            )}
          </div>

          {unreadCount > 0 && (
            <Badge variant={isActive ? 'inverted' : 'accent'} className="shrink-0">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </button>
  )
}
