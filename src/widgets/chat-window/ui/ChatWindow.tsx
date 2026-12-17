import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  ArrowLeft,
  ChevronDown,
  MessageSquare,
  PanelRight,
  Plus,
} from 'lucide-react'
import {
  cn,
  formatDateDivider,
  formatParticipantsCount,
  isSameDay,
} from '@/shared/lib'
import { Avatar, Badge, Button, Spinner, Tooltip } from '@/shared/ui'
import { useChatStateStore, type ChatPreview } from '@/entities/chat'
import {
  MessageBubble,
  mergeChatMessages,
  useChatMessagesQuery,
  usePendingMessagesStore,
  type Message,
} from '@/entities/message'
import { useSession } from '@/entities/session'
import { useSendTextMessage } from '@/features/send-message'
import { MessageComposer } from './MessageComposer'

export interface ChatWindowProps {
  chat: ChatPreview | null
  isLoadingChat?: boolean
  onBack?: () => void
  onOpenCreateChat: () => void
  className?: string
}

const GROUP_GAP_MS = 5 * 60 * 1000
const NEAR_BOTTOM_THRESHOLD_PX = 140
const EMPTY_PENDING: Message[] = []

function canGroupTogether(prev: Message | undefined, current: Message): boolean {
  if (!prev) {
    return false
  }
  if (prev.senderId !== current.senderId) {
    return false
  }
  if (!isSameDay(prev.createdAt, current.createdAt)) {
    return false
  }
  const diff = Math.abs(Date.parse(current.createdAt) - Date.parse(prev.createdAt))
  return !Number.isNaN(diff) && diff <= GROUP_GAP_MS
}

export function ChatWindow({
  chat,
  isLoadingChat = false,
  onBack,
  onOpenCreateChat,
  className,
}: ChatWindowProps) {
  const { data: currentUser } = useSession()
  const toggleInfoDrawer = useChatStateStore((state) => state.toggleInfoDrawer)
  const isInfoDrawerOpen = useChatStateStore((state) => state.isInfoDrawerOpen)

  const chatId = chat?.id ?? null
  const pendingMessages = usePendingMessagesStore(
    (state) => (chatId ? state.byChatId[chatId] ?? EMPTY_PENDING : EMPTY_PENDING),
  )

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useChatMessagesQuery(chatId)

  const { retryMessage } = useSendTextMessage(chatId ?? '')

  const messages = useMemo(
    () => mergeChatMessages(data?.pages, pendingMessages),
    [data?.pages, pendingMessages],
  )

  const participantsById = useMemo(() => {
    const map = new Map<string, { username: string; avatarUrl: string }>()
    if (chat) {
      for (const participant of chat.participants) {
        map.set(participant.id, {
          username: participant.username,
          avatarUrl: participant.avatarUrl,
        })
      }
    }
    return map
  }, [chat])

  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const topSentinelRef = useRef<HTMLDivElement | null>(null)
  const isNearBottomRef = useRef(true)
  const prevScrollSnapshotRef = useRef<{ height: number; top: number } | null>(null)
  const prevLastMessageIdRef = useRef<string | null>(null)
  const prevChatIdRef = useRef<string | null>(null)
  const initialScrolledChatRef = useRef<string | null>(null)

  const [showScrollBottom, setShowScrollBottom] = useState(false)
  const [unreadBelowCount, setUnreadBelowCount] = useState(0)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const container = scrollContainerRef.current
    if (!container) {
      return
    }
    container.scrollTo({ top: container.scrollHeight, behavior })
    isNearBottomRef.current = true
    setShowScrollBottom(false)
    setUnreadBelowCount(0)
  }, [])

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current
    if (!container) {
      return
    }
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight
    const nearBottom = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX
    isNearBottomRef.current = nearBottom
    setShowScrollBottom(!nearBottom)
    if (nearBottom) {
      setUnreadBelowCount(0)
    }
  }, [])

  useEffect(() => {
    if (prevChatIdRef.current !== chatId) {
      prevChatIdRef.current = chatId
      prevLastMessageIdRef.current = null
      prevScrollSnapshotRef.current = null
      initialScrolledChatRef.current = null
      isNearBottomRef.current = true
      setShowScrollBottom(false)
      setUnreadBelowCount(0)
    }
  }, [chatId])

  useLayoutEffect(() => {
    const container = scrollContainerRef.current
    if (!container || !chatId) {
      return
    }

    if (prevScrollSnapshotRef.current) {
      const { height, top } = prevScrollSnapshotRef.current
      const delta = container.scrollHeight - height
      if (delta > 0) {
        container.scrollTop = top + delta
      }
      prevScrollSnapshotRef.current = null
      return
    }

    if (messages.length === 0) {
      return
    }

    const lastMessage = messages[messages.length - 1]
    if (initialScrolledChatRef.current !== chatId) {
      initialScrolledChatRef.current = chatId
      prevLastMessageIdRef.current = lastMessage.id
      container.scrollTop = container.scrollHeight
      isNearBottomRef.current = true
      setShowScrollBottom(false)
      setUnreadBelowCount(0)
      return
    }

    if (prevLastMessageIdRef.current !== lastMessage.id) {
      const isOwn = lastMessage.senderId === currentUser?.id
      prevLastMessageIdRef.current = lastMessage.id
      if (isOwn || isNearBottomRef.current) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth',
        })
        setUnreadBelowCount(0)
      } else {
        setUnreadBelowCount((count) => count + 1)
      }
    }
  }, [chatId, messages, currentUser?.id])

  useEffect(() => {
    const sentinel = topSentinelRef.current
    const container = scrollContainerRef.current
    if (!sentinel || !container || !hasNextPage || isFetchingNextPage) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          prevScrollSnapshotRef.current = {
            height: container.scrollHeight,
            top: container.scrollTop,
          }
          void fetchNextPage()
        }
      },
      {
        root: container,
        rootMargin: '120px 0px 0px 0px',
      },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage, chatId])

  if (!chat) {
    if (isLoadingChat) {
      return (
        <section
          className={cn(
            'flex-1 flex items-center justify-center tg-chat-wallpaper text-tg-secondary',
            className,
          )}
        >
          <Spinner size="md" className="text-tg-accent" />
        </section>
      )
    }

    return (
      <section
        className={cn(
          'flex-1 flex flex-col items-center justify-center tg-chat-wallpaper p-6 text-center',
          className,
        )}
      >
        <div className="max-w-xs rounded-2xl bg-tg-surface/90 backdrop-blur-md border border-tg-border px-6 py-7 shadow-xl flex flex-col items-center gap-3.5">
          <div className="h-14 w-14 rounded-2xl bg-tg-accent/15 text-tg-accent flex items-center justify-center">
            <MessageSquare className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-tg-primary">
              Выберите чат или создайте новый
            </h2>
            <p className="text-xs text-tg-secondary leading-relaxed">
              Обменивайтесь текстовыми и голосовыми сообщениями в реальном времени
            </p>
          </div>
          <Button size="md" onClick={onOpenCreateChat} className="mt-1">
            <Plus className="h-4 w-4" />
            Новый чат
          </Button>
        </div>
      </section>
    )
  }

  const isGroupChat = chat.participants.length > 2

  return (
    <section className={cn('flex-1 flex flex-col min-w-0 h-full', className)}>
      <header className="h-14 shrink-0 bg-tg-surface border-b border-tg-border px-3 sm:px-4 flex items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {onBack && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              aria-label="Назад к списку чатов"
              className="md:hidden shrink-0"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}

          <button
            type="button"
            onClick={toggleInfoDrawer}
            className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl py-1 px-1.5 -ml-1.5 hover:bg-tg-hover/70 transition-colors cursor-pointer"
          >
            <Avatar
              seed={chat.id}
              name={chat.name}
              src={chat.avatarUrl || undefined}
              size="sm"
            />
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-tg-primary truncate leading-tight">
                {chat.name}
              </h2>
              <p className="text-xs text-tg-secondary truncate leading-tight mt-0.5">
                {formatParticipantsCount(chat.participants.length)}
              </p>
            </div>
          </button>
        </div>

        <Tooltip label={isInfoDrawerOpen ? 'Скрыть информацию' : 'Информация о чате'}>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleInfoDrawer}
            aria-label="Информация о чате"
            aria-pressed={isInfoDrawerOpen}
            className={cn(isInfoDrawerOpen && 'bg-tg-hover text-tg-accent')}
          >
            <PanelRight className="h-[18px] w-[18px]" />
          </Button>
        </Tooltip>
      </header>

      <div className="relative flex-1 min-h-0 tg-chat-wallpaper">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto py-3"
        >
          <div className="max-w-3xl mx-auto min-h-full flex flex-col justify-end">
            <div ref={topSentinelRef} className="h-1 shrink-0" />

            {isFetchingNextPage && (
              <div className="flex items-center justify-center py-3 text-tg-secondary">
                <Spinner size="sm" />
              </div>
            )}

            {isLoading ? (
              <div className="flex-1 flex items-center justify-center py-16 text-tg-secondary">
                <Spinner size="md" />
              </div>
            ) : isError ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 px-4 text-center">
                <div className="rounded-2xl bg-tg-surface/90 border border-tg-border px-5 py-4 flex flex-col items-center gap-3">
                  <p className="text-sm text-tg-secondary">
                    Не удалось загрузить историю сообщений
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                    Повторить
                  </Button>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-16 px-4">
                <span className="rounded-full bg-tg-date-pill backdrop-blur-sm px-4 py-1.5 text-xs font-medium text-white shadow-sm">
                  Сообщений пока нет — начните диалог
                </span>
              </div>
            ) : (
              <div className="flex flex-col pb-2">
                {messages.map((message, index) => {
                  const prev = messages[index - 1]
                  const next = messages[index + 1]
                  const showDateDivider =
                    !prev || !isSameDay(prev.createdAt, message.createdAt)
                  const isFirstInGroup = showDateDivider || !canGroupTogether(prev, message)
                  const isLastInGroup = !next || !canGroupTogether(message, next)
                  const isOutgoing = message.senderId === currentUser?.id
                  const sender = participantsById.get(message.senderId)

                  return (
                    <Fragment key={message.id}>
                      {showDateDivider && (
                        <div className="sticky top-2 z-10 flex justify-center my-3 pointer-events-none">
                          <span className="rounded-full bg-tg-date-pill backdrop-blur-md px-3 py-1 text-[11.5px] font-medium text-white shadow-sm">
                            {formatDateDivider(message.createdAt)}
                          </span>
                        </div>
                      )}

                      <MessageBubble
                        message={message}
                        isOutgoing={isOutgoing}
                        isFirstInGroup={isFirstInGroup}
                        isLastInGroup={isLastInGroup}
                        showSenderName={isGroupChat}
                        showAvatar={isGroupChat}
                        senderName={sender?.username ?? 'Участник'}
                        senderAvatarUrl={sender?.avatarUrl}
                        onRetry={retryMessage}
                      />
                    </Fragment>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {showScrollBottom && (
          <div className="absolute right-4 bottom-4 z-20">
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              aria-label="Прокрутить вниз"
              className="relative h-11 w-11 rounded-full bg-tg-elevated border border-tg-border text-tg-secondary hover:text-tg-primary hover:bg-tg-hover shadow-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
            >
              <ChevronDown className="h-5 w-5" />
              {unreadBelowCount > 0 && (
                <Badge
                  variant="accent"
                  className="absolute -top-2 -right-1 shadow-md"
                >
                  {unreadBelowCount > 99 ? '99+' : unreadBelowCount}
                </Badge>
              )}
            </button>
          </div>
        )}
      </div>

      <MessageComposer
        key={chat.id}
        chatId={chat.id}
        onMessageSent={() => scrollToBottom('smooth')}
      />
    </section>
  )
}
