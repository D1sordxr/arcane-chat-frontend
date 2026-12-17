import type { ApiErrorResponse, FieldViolation } from './types'

export class ApiError extends Error {
  readonly status: number
  readonly code: number | undefined
  readonly fieldErrors: Record<string, string>
  readonly violations: FieldViolation[]
  readonly requestId: string | undefined

  constructor(params: {
    status: number
    message: string
    code?: number
    violations?: FieldViolation[]
    requestId?: string
  }) {
    super(params.message)
    this.name = 'ApiError'
    this.status = params.status
    this.code = params.code
    this.violations = params.violations ?? []
    this.requestId = params.requestId
    this.fieldErrors = {}
    for (const violation of this.violations) {
      if (violation.field && !this.fieldErrors[violation.field]) {
        this.fieldErrors[violation.field] =
          violation.description || violation.reason || 'Некорректное значение'
      }
    }
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseViolation(raw: unknown): FieldViolation | null {
  if (!isRecord(raw)) {
    return null
  }
  const field = typeof raw.field === 'string' ? raw.field : ''
  const reason = typeof raw.reason === 'string' ? raw.reason : ''
  const description = typeof raw.description === 'string' ? raw.description : ''
  if (!field && !description && !reason) {
    return null
  }
  return { field, reason, description }
}

export function extractFieldViolations(payload: unknown): FieldViolation[] {
  if (!isRecord(payload) || !Array.isArray(payload.details)) {
    return []
  }

  const violations: FieldViolation[] = []
  for (const detail of payload.details) {
    if (!isRecord(detail)) {
      continue
    }
    const rawList = Array.isArray(detail.field_violations)
      ? detail.field_violations
      : Array.isArray(detail.fieldViolations)
        ? detail.fieldViolations
        : []
    for (const item of rawList) {
      const parsed = parseViolation(item)
      if (parsed) {
        violations.push(parsed)
      }
    }
  }
  return violations
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Проверьте введённые данные'
    case 401:
      return 'Требуется авторизация'
    case 403:
      return 'Недостаточно прав для выполнения операции'
    case 404:
      return 'Ресурс не найден'
    case 409:
      return 'Конфликт данных'
    case 429:
      return 'Слишком много запросов, попробуйте позже'
    default:
      return status >= 500 ? 'Внутренняя ошибка сервера' : 'Ошибка запроса'
  }
}

export function parseApiErrorResponse(
  status: number,
  body: unknown,
  requestId?: string,
): ApiError {
  const payload = isRecord(body) ? (body as ApiErrorResponse) : undefined
  const violations = extractFieldViolations(payload)
  const rawMessage =
    typeof payload?.message === 'string' && payload.message.trim().length > 0
      ? payload.message.trim()
      : defaultMessageForStatus(status)
  const code = typeof payload?.code === 'number' ? payload.code : undefined

  return new ApiError({
    status,
    code,
    message: rawMessage,
    violations,
    requestId,
  })
}

export function localizeApiErrorMessage(error: ApiError): string {
  const normalized = error.message.toLowerCase()
  if (normalized.includes('invalid credentials')) {
    return 'Неверный email или пароль'
  }
  if (normalized.includes('user already exists')) {
    return 'Пользователь с таким email уже существует'
  }
  if (normalized.includes('user is already a chat member')) {
    return 'Пользователь уже является участником чата'
  }
  if (normalized.includes('chat access denied')) {
    return 'Нет доступа к этому чату'
  }
  if (normalized.includes('some users do not exist') || normalized.includes('user not found')) {
    return 'Пользователь не найден'
  }
  if (error.violations.length > 0) {
    return 'Проверьте правильность заполнения полей'
  }
  if (error.status === 401) {
    return 'Сессия истекла, войдите снова'
  }
  if (error.status === 403) {
    return 'Доступ запрещён'
  }
  if (error.status === 409) {
    return 'Такая запись уже существует'
  }
  if (error.status >= 500) {
    return 'Ошибка сервера, попробуйте позже'
  }
  return error.message
}
