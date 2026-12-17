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

function resolveMediaBaseUrl(): string {
  const configured = import.meta.env.VITE_MEDIA_BASE_URL
  if (configured !== undefined) {
    return trimTrailingSlash(configured.trim())
  }
  return ''
}

export const env = {
  apiUrl: resolveApiUrl(),
  wsUrl: resolveWsUrl(),
  mediaBaseUrl: resolveMediaBaseUrl(),
} as const
