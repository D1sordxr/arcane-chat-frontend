import { Link, Navigate, Outlet } from 'react-router-dom'
import { Button, Spinner } from '@/shared/ui'
import { useSession } from '@/entities/session'

function FullscreenSplash() {
  return (
    <div className="h-dvh w-full flex flex-col items-center justify-center gap-3 bg-tg-canvas text-tg-secondary">
      <Spinner size="lg" className="text-tg-accent" />
      <p className="text-xs font-medium tracking-wide">Загрузка Arcane Chat...</p>
    </div>
  )
}

export function ProtectedRoute() {
  const { data: user, isPending, isError, refetch } = useSession()

  if (isPending) {
    return <FullscreenSplash />
  }

  if (isError) {
    return (
      <div className="h-dvh w-full flex flex-col items-center justify-center gap-4 p-4 bg-tg-canvas text-center">
        <div className="max-w-sm rounded-2xl bg-tg-surface border border-tg-border p-6 shadow-xl flex flex-col items-center gap-3">
          <p className="text-sm font-medium text-tg-primary">
            Не удалось проверить сессию
          </p>
          <p className="text-xs text-tg-secondary">
            Проверьте подключение к серверу и попробуйте снова
          </p>
          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" onClick={() => void refetch()}>
              Повторить
            </Button>
            <Link
              to="/login"
              className="text-xs font-medium text-tg-accent hover:underline px-2 py-1"
            >
              На экран входа
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export function GuestOnlyRoute() {
  const { data: user, isPending } = useSession()

  if (isPending) {
    return <FullscreenSplash />
  }

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
