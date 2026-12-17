import { env } from '@/shared/config'
import { generateUuid } from '@/shared/lib'
import { ApiError, parseApiErrorResponse } from './error'

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  skipAuthHandler?: boolean
}

function buildUrl(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${env.apiUrl}${normalizedPath}`
}

async function readResponsePayload(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) {
    return null
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    return { message: text }
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, signal, skipAuthHandler = false } = options
  const requestId = generateUuid()

  const headers: Record<string, string> = {
    'X-Request-Id': requestId,
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
      signal,
    })
  } catch {
    throw new ApiError({
      status: 0,
      message: 'Не удалось связаться с сервером',
      requestId,
    })
  }

  const responseRequestId = response.headers.get('X-Request-Id') ?? requestId
  const payload = await readResponsePayload(response)

  if (!response.ok) {
    const apiError = parseApiErrorResponse(response.status, payload, responseRequestId)
    if (response.status === 401 && !skipAuthHandler) {
      unauthorizedHandler?.()
    }
    throw apiError
  }

  return (payload ?? {}) as T
}

export async function uploadPresignedBlob(
  uploadUrl: string,
  blob: Blob,
  contentType: string,
  signal?: AbortSignal,
): Promise<void> {
  let response: Response
  try {
    response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': contentType,
      },
      body: blob,
      signal,
    })
  } catch {
    throw new ApiError({
      status: 0,
      message: 'Не удалось загрузить аудиофайл',
    })
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      message: 'Ошибка загрузки аудиофайла в хранилище',
    })
  }
}
