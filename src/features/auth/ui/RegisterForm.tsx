import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AtSign, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { authApi, isApiError, localizeApiErrorMessage } from '@/shared/api'
import { Button, Input } from '@/shared/ui'
import { sessionQueryKey } from '@/entities/session'

const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length
}

export function RegisterForm() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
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

    const trimmedUsername = username.trim()
    const trimmedEmail = email.trim()
    const nextErrors: Record<string, string> = {}

    if (trimmedUsername.length < 3 || trimmedUsername.length > 32) {
      nextErrors.username = 'Имя пользователя должно содержать от 3 до 32 символов'
    } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
      nextErrors.username = 'Допустимы только латинские буквы, цифры и _'
    }

    if (!trimmedEmail || trimmedEmail.length > 254) {
      nextErrors.email = 'Введите корректный email'
    }

    if (password.length < 8) {
      nextErrors.password = 'Минимум 8 символов'
    } else if (utf8ByteLength(password) > 72) {
      nextErrors.password = 'Пароль слишком длинный (максимум 72 байта)'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      await authApi.register({
        username: trimmedUsername,
        email: trimmedEmail,
        password,
      })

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
      } catch {
        navigate('/login', {
          replace: true,
          state: {
            email: trimmedEmail,
            notice: 'Аккаунт успешно создан. Войдите с указанными данными.',
          },
        })
      }
    } catch (error) {
      if (isApiError(error)) {
        if (Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors(error.fieldErrors)
        }
        setFormError(localizeApiErrorMessage(error))
      } else {
        setFormError('Не удалось завершить регистрацию')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="rounded-xl bg-tg-danger/12 border border-tg-danger/35 px-3.5 py-2.5 text-xs text-tg-danger leading-relaxed"
        >
          {formError}
        </div>
      )}

      <Input
        id="register-username"
        type="text"
        label="Имя пользователя"
        placeholder="arcane_user"
        autoComplete="username"
        hint="От 3 до 32 символов: латинские буквы, цифры и _"
        value={username}
        onChange={(event) => {
          setUsername(event.target.value)
          if (fieldErrors.username) {
            setFieldErrors((prev) => ({ ...prev, username: '' }))
          }
        }}
        error={fieldErrors.username}
        leftSlot={<AtSign className="h-4 w-4" />}
      />

      <Input
        id="register-email"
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
        id="register-password"
        type={showPassword ? 'text' : 'password'}
        label="Пароль"
        placeholder="Минимум 8 символов"
        autoComplete="new-password"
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
        Создать аккаунт
      </Button>
    </form>
  )
}
