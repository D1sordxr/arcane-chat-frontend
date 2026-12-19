interface LocationLike {
  protocol: string
  hostname: string
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

function resolveApiUrl(): string {
  const configured = import.meta.env.VITE_API_URL
  if (configured !== undefined) {
    return trimTrailingSlash(configured.trim())
  }
  return 'http://localhost:8080'
}

function resolveWsUrl(): string {
  const configured = import.meta.env.VITE_WS_URL
  if (configured !== undefined) {
    const trimmed = configured.trim()
    if (trimmed.length > 0) {
      return trimmed
    }
    if (typeof window !== 'undefined' && window.location) {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${protocol}//${window.location.host}/ws`
    }
  }
  return 'ws://localhost:8081/ws'
}

export function resolveMediaBaseUrl(
  configured: string | undefined = import.meta.env.VITE_MEDIA_BASE_URL,
  location: LocationLike | undefined = typeof window !== 'undefined' ? window.location : undefined,
): string {
  if (configured !== undefined) {
    const trimmed = trimTrailingSlash(configured.trim())
    if (trimmed.startsWith(':') && location) {
      return `${location.protocol}//${location.hostname}${trimmed}`
    }
    return trimmed
  }
  return ''
}

export const env = {
  apiUrl: resolveApiUrl(),
  wsUrl: resolveWsUrl(),
  mediaBaseUrl: resolveMediaBaseUrl(),
} as const
