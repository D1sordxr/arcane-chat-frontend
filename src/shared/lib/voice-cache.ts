import { env } from '@/shared/config'

const voiceBlobCache = new Map<string, string>()

export function cacheVoiceBlobUrl(objectKey: string, blob: Blob): string {
  const existing = voiceBlobCache.get(objectKey)
  if (existing) {
    URL.revokeObjectURL(existing)
  }
  const url = URL.createObjectURL(blob)
  voiceBlobCache.set(objectKey, url)
  return url
}

export function resolveVoiceUrl(objectKey: string): string | null {
  const cached = voiceBlobCache.get(objectKey)
  if (cached) {
    return cached
  }
  if (env.mediaBaseUrl) {
    const normalizedKey = objectKey.replace(/^\/+/, '')
    return `${env.mediaBaseUrl}/${normalizedKey}`
  }
  return null
}

export function clearVoiceBlobCache(): void {
  for (const url of voiceBlobCache.values()) {
    URL.revokeObjectURL(url)
  }
  voiceBlobCache.clear()
}
