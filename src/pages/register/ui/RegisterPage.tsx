import { Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RegisterForm } from '@/features/auth'
import { ThemeToggleButton } from '@/features/toggle-theme'

export function RegisterPage() {
  return (
    <main className="relative min-h-dvh w-full flex items-center justify-center p-4 bg-tg-canvas tg-chat-wallpaper">
      <div className="fixed top-4 right-4 z-10">
        <ThemeToggleButton className="bg-tg-surface/90 border border-tg-border shadow-md" />
      </div>

      <div className="w-full max-w-[400px] rounded-3xl bg-tg-surface border border-tg-border shadow-2xl p-7 sm:p-8">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-tg-accent to-[#2b5278] text-white flex items-center justify-center shadow-lg mb-4">
            <Send className="h-7 w-7 -translate-x-0.5 translate-y-0.5" />
          </div>
          <h1 className="text-xl font-bold text-tg-primary tracking-tight">
            Регистрация
          </h1>
          <p className="text-xs text-tg-secondary mt-1.5">
            Создайте аккаунт, чтобы начать общение
          </p>
        </div>

        <RegisterForm />

        <p className="mt-6 text-center text-xs text-tg-secondary">
          Уже есть аккаунт?{' '}
          <Link
            to="/login"
            className="font-medium text-tg-accent hover:underline"
          >
            Войти
          </Link>
        </p>
      </div>
    </main>
  )
}
