import { useEffect, useMemo, useRef, useState } from 'react'
import {
  LogOut,
  Menu,
  MessageSquarePlus,
  RefreshCw,
  SquarePen,
  WifiOff,
} from 'lucide-react'
import { cn } from '@/shared/lib'
import { Button, Spinner, Tooltip } from '@/shared/ui'
import { useWsStatusStore, wsClient } from '@/shared/ws'
import {
  ChatListItem,
  useChatStateStore,
  useChatsQuery,
} from '@/entities/chat'
import { useSession } from '@/entities/session'
import { UserAvatar } from '@/entities/user'
import { useLogout } from '@/features/auth'
import { ChatSearchInput, filterChatPreviews } from '@/features/search-chats'
import { ThemeToggleButton } from '@/features/toggle-theme'

export interface ChatSidebarProps {
  activeChatId: string | null
  onSelectChat: (chatId: string) => void
  onOpenCreateChat: () => void
  className?: string
}

export function ChatSidebar({
  activeChatId,
  onSelectChat,
  onOpenCreateChat,
  className,
}: ChatSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const { data: currentUser } = useSession()
  const { data: chats = [], isLoading, isError, refetch } = useChatsQuery(Boolean(currentUser))
  const wsStatus = useWsStatusStore((state) => state.status)
  const unreadByChatId = useChatStateStore((state) => state.unreadByChatId)
  const readChatIds = useChatStateStore((state) => state.readChatIds)
  const { logout, isPending: isLoggingOut } = useLogout()

  useEffect(() => {
    if (!isMenuOpen) {
      return
    }
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  const filteredChats = useMemo(
    () => filterChatPreviews(chats, searchQuery),
    [chats, searchQuery],
  )

  const statusText = (() => {
    switch (wsStatus) {
      case 'connecting':
        return 'Подключение...'
      case 'reconnecting':
        return 'Переподключение...'
      case 'disconnected':
        return 'Нет соединения'
      default:
        return null
    }
  })()

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-tg-surface border-r border-tg-border select-none',
        className,
      )}
    >
      <header className="relative flex items-center justify-between gap-2 h-14 px-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0" ref={menuRef}>
          <Tooltip label="Профиль и меню">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label="Открыть меню профиля"
              aria-expanded={isMenuOpen}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </Tooltip>

          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold text-tg-primary truncate leading-tight">
              Arcane Chat
            </h1>
            {statusText ? (
              <div className="flex items-center gap-1.5 text-[11px] text-tg-accent leading-tight">
                {wsStatus === 'disconnected' ? (
                  <WifiOff className="h-3 w-3 text-tg-danger shrink-0" />
                ) : (
                  <Spinner size="sm" className="h-2.5 w-2.5 border-[1.5px]" />
                )}
                <span
                  className={cn(
                    'truncate',
                    wsStatus === 'disconnected' && 'text-tg-danger',
                  )}
                >
                  {statusText}
                </span>
              </div>
            ) : currentUser ? (
              <p className="text-[11px] text-tg-secondary truncate leading-tight">
                @{currentUser.username}
              </p>
            ) : null}
          </div>

          {isMenuOpen && currentUser && (
            <div className="absolute left-3 top-[52px] z-40 w-64 rounded-2xl bg-tg-elevated border border-tg-border shadow-2xl p-2 animate-scale-in">
              <div className="flex items-center gap-3 px-2.5 py-2.5 border-b border-tg-border mb-1.5">
                <UserAvatar
                  userId={currentUser.id}
                  username={currentUser.username}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-tg-primary truncate">
                    {currentUser.username}
                  </div>
                  <div className="text-xs text-tg-secondary truncate">
                    {currentUser.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false)
                  onOpenCreateChat()
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-tg-primary hover:bg-tg-hover transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="h-4 w-4 text-tg-secondary" />
                <span>Новый чат</span>
              </button>

              <ThemeToggleButton showLabel />

              <div className="my-1 border-t border-tg-border" />

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => {
                  setIsMenuOpen(false)
                  void logout()
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-tg-danger hover:bg-tg-danger/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Выйти</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <ThemeToggleButton />
          <Tooltip label="Новый чат">
            <Button
              variant="ghost"
              size="icon"
              onClick={onOpenCreateChat}
              aria-label="Создать новый чат"
            >
              <SquarePen className="h-[18px] w-[18px]" />
            </Button>
          </Tooltip>
          <Tooltip label="Выйти">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void logout()}
              disabled={isLoggingOut}
              aria-label="Выйти из аккаунта"
              className="hover:text-tg-danger"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </Button>
          </Tooltip>
        </div>
      </header>

      {(wsStatus === 'disconnected' || wsStatus === 'reconnecting') && (
        <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl bg-tg-warning/12 border border-tg-warning/30 px-3 py-1.5 text-xs text-tg-primary">
          <span className="truncate">
            {wsStatus === 'reconnecting'
              ? 'Восстановление соединения...'
              : 'Соединение прервано'}
          </span>
          <button
            type="button"
            onClick={() => wsClient.reconnectNow()}
            className="inline-flex items-center gap-1 text-tg-accent font-medium hover:underline cursor-pointer shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            Повторить
          </button>
        </div>
      )}

      <div className="px-3 pb-2.5 shrink-0">
        <ChatSearchInput value={searchQuery} onChange={setSearchQuery} />
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {isLoading ? (
          <div className="flex flex-col gap-1.5 px-1 pt-1">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 px-2 py-2.5 rounded-xl animate-pulse"
              >
                <div className="h-12 w-12 rounded-full bg-tg-input shrink-0" />
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <div className="h-3.5 w-2/5 rounded bg-tg-input" />
                  <div className="h-3 w-4/5 rounded bg-tg-input" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center">
            <p className="text-sm text-tg-secondary">Не удалось загрузить чаты</p>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Повторить
            </Button>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14 px-5 text-center">
            <div className="h-12 w-12 rounded-full bg-tg-input flex items-center justify-center text-tg-muted">
              <MessageSquarePlus className="h-5 w-5" />
            </div>
            {searchQuery.trim() ? (
              <p className="text-sm text-tg-secondary">Чаты по запросу не найдены</p>
            ) : (
              <>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-tg-primary">Нет активных чатов</p>
                  <p className="text-xs text-tg-secondary">
                    Создайте первый диалог или групповой чат
                  </p>
                </div>
                <Button size="sm" onClick={onOpenCreateChat}>
                  Создать чат
                </Button>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredChats.map((chat) => {
              const isActive = chat.id === activeChatId
              const localUnread = unreadByChatId[chat.id] ?? 0
              const baseUnread = readChatIds[chat.id] ? 0 : chat.unreadCount
              const unreadCount = isActive ? 0 : baseUnread + localUnread

              return (
                <ChatListItem
                  key={chat.id}
                  chat={chat}
                  currentUserId={currentUser?.id ?? ''}
                  isActive={isActive}
                  unreadCount={unreadCount}
                  onSelect={onSelectChat}
                />
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
