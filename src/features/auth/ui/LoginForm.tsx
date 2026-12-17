import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { authApi, isApiError, localizeApiErrorMessage } from '@/shared/api'
import { Button, Input } from '@/shared/ui'
import { sessionQueryKey } from '@/entities/session'

export interface LoginFormProps {
  initialEmail?: string
  notice?: string
}

export function LoginForm({ initialEmail = '', notice }: LoginFormProps) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)

    const nextErrors: Record<string, string> = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Введите email'
    }
    if (!password) {
      nextErrors.password = 'Введите пароль'
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      await authApi.login({ email: trimmedEmail, password })
      const meResponse = await authApi.getCurrentUser({ skipAuthHandler: true })
      queryClient.setQueryData(sessionQueryKey, {
        id: meResponse.user.user_id,
        username: meResponse.user.username,
        email: meResponse.user.email,
        createdAt: meResponse.user.created_at,
      })
      navigate('/', { replace: true })
    } catch (error) {
      if (isApiError(error)) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors(error.fieldErrors)
        }
        setFormError(localizeApiErrorMessage(error))
      } else {
        setFormError('Не удалось выполнить вход')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {notice && (
        <div
          role="status"
          className="rounded-xl bg-tg-success/15 border border-tg-success/35 px-3.5 py-2.5 text-xs text-tg-success leading-relaxed"
        >
          {notice}
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-xl bg-tg-danger/12 border border-tg-danger/35 px-3.5 py-2.5 text-xs text-tg-danger leading-relaxed"
        >
          {formError}
        </div>
      )}

      <Input
        id="login-email"
        type="email"
        label="Email"
        placeholder="name@example.com"
        autoComplete="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value)
          if (fieldErrors.email) {
            setFieldErrors((prev) => ({ ...prev, email: '' }))
          }
        }}
        error={fieldErrors.email}
        leftSlot={<Mail className="h-4 w-4" />}
      />

      <Input
        id="login-password"
        type={showPassword ? 'text' : 'password'}
        label="Пароль"
        placeholder="Введите пароль"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value)
          if (fieldErrors.password) {
            setFieldErrors((prev) => ({ ...prev, password: '' }))
          }
        }}
        error={fieldErrors.password}
        leftSlot={<Lock className="h-4 w-4" />}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            className="p-1 text-tg-muted hover:text-tg-primary transition-colors cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
      />

      <Button type="submit" size="lg" loading={isSubmitting} className="w-full mt-1">
        Войти
      </Button>
    </form>
  )
}
