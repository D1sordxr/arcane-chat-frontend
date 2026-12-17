import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { cn } from '@/shared/lib'
import { useChatStateStore, useChatsQuery } from '@/entities/chat'
import { useSession } from '@/entities/session'
import { CreateChatModal } from '@/features/create-chat'
import { ChatInfoDrawer } from '@/widgets/chat-info-drawer'
import { ChatSidebar } from '@/widgets/chat-sidebar'
import { ChatWindow } from '@/widgets/chat-window'

export function MessengerPage() {
  const { chatId: routeChatId } = useParams<{ chatId?: string }>()
  const navigate = useNavigate()
  const [isCreateChatOpen, setIsCreateChatOpen] = useState(false)

  const { data: currentUser } = useSession()
  const { data: chats = [], isLoading: isChatsLoading } = useChatsQuery(Boolean(currentUser))

  const setActiveChatId = useChatStateStore((state) => state.setActiveChatId)
  const isInfoDrawerOpen = useChatStateStore((state) => state.isInfoDrawerOpen)
  const setInfoDrawerOpen = useChatStateStore((state) => state.setInfoDrawerOpen)

  const activeChatId = routeChatId ?? null

  useEffect(() => {
    setActiveChatId(activeChatId)
  }, [activeChatId, setActiveChatId])

  const activeChat = useMemo(
    () => (activeChatId ? chats.find((chat) => chat.id === activeChatId) ?? null : null),
    [chats, activeChatId],
  )

  const handleSelectChat = (chatId: string) => {
    navigate(`/chat/${chatId}`)
  }

  const handleBackToList = () => {
    setInfoDrawerOpen(false)
    navigate('/')
  }

  return (
    <div className="h-dvh w-full flex overflow-hidden bg-tg-canvas text-tg-primary">
      <ChatSidebar
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onOpenCreateChat={() => setIsCreateChatOpen(true)}
        className={cn(
          'w-full md:w-[330px] lg:w-[360px] shrink-0',
          activeChatId ? 'hidden md:flex' : 'flex',
        )}
      />

      <ChatWindow
        chat={activeChat}
        isLoadingChat={Boolean(activeChatId) && isChatsLoading}
        onBack={handleBackToList}
        onOpenCreateChat={() => setIsCreateChatOpen(true)}
        className={cn(activeChatId ? 'flex' : 'hidden md:flex')}
      />

      <ChatInfoDrawer
        chat={activeChat}
        open={isInfoDrawerOpen}
        onClose={() => setInfoDrawerOpen(false)}
      />

      <CreateChatModal
        open={isCreateChatOpen}
        onClose={() => setIsCreateChatOpen(false)}
        onCreated={(created) => navigate(`/chat/${created.id}`)}
      />
    </div>
  )
}
