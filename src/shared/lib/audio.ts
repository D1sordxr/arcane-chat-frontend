export type SupportedVoiceContentType =
  | 'audio/webm'
  | 'audio/ogg'
  | 'audio/wav'
  | 'audio/mpeg'

export interface SelectedAudioFormat {
  mimeType: string
  contentType: SupportedVoiceContentType
}

const RECORDER_CANDIDATES: ReadonlyArray<SelectedAudioFormat> = [
  { mimeType: 'audio/webm;codecs=opus', contentType: 'audio/webm' },
  { mimeType: 'audio/webm', contentType: 'audio/webm' },
  { mimeType: 'audio/ogg;codecs=opus', contentType: 'audio/ogg' },
  { mimeType: 'audio/ogg', contentType: 'audio/ogg' },
  { mimeType: 'audio/mpeg', contentType: 'audio/mpeg' },
  { mimeType: 'audio/wav', contentType: 'audio/wav' },
]

export function pickSupportedAudioFormat(): SelectedAudioFormat {
  if (
    typeof MediaRecorder !== 'undefined' &&
    typeof MediaRecorder.isTypeSupported === 'function'
  ) {
    for (const candidate of RECORDER_CANDIDATES) {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate
      }
    }
  }
  return { mimeType: '', contentType: 'audio/webm' }
}

export function normalizeContentType(mimeType: string): SupportedVoiceContentType {
  const base = mimeType.split(';')[0]?.trim().toLowerCase()
  switch (base) {
    case 'audio/ogg':
      return 'audio/ogg'
    case 'audio/wav':
    case 'audio/x-wav':
      return 'audio/wav'
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'audio/mpeg'
    default:
      return 'audio/webm'
  }
}

export function decodeWaveform(base64?: string, barCount = 32): number[] {
  if (!base64) {
    return []
  }

  try {
    const binary = atob(base64)
    if (binary.length === 0) {
      return []
    }
    const raw: number[] = []
    for (let i = 0; i < binary.length; i += 1) {
      raw.push(binary.charCodeAt(i) / 255)
    }
    return resampleBars(raw, barCount)
  } catch {
    return []
  }
}

export function generateFallbackWaveform(seed: string, barCount = 32): number[] {
  let state = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    state ^= seed.charCodeAt(i)
    state = Math.imul(state, 16777619)
  }

  const bars: number[] = []
  for (let i = 0; i < barCount; i += 1) {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    const normalized = ((state >>> 0) % 100) / 100
    const envelope = Math.sin(((i + 1) / (barCount + 1)) * Math.PI)
    const amplitude = 0.2 + normalized * 0.65 * (0.45 + envelope * 0.55)
    bars.push(Math.min(1, Math.max(0.16, amplitude)))
  }
  return bars
}

function resampleBars(samples: number[], targetCount: number): number[] {
  if (samples.length === targetCount) {
    return samples.map((value) => Math.max(0.14, Math.min(1, value)))
  }

  const result: number[] = []
  const step = samples.length / targetCount
  for (let i = 0; i < targetCount; i += 1) {
    const start = Math.floor(i * step)
    const end = Math.max(start + 1, Math.floor((i + 1) * step))
    let sum = 0
    for (let j = start; j < end && j < samples.length; j += 1) {
      sum += samples[j]
    }
    const avg = sum / Math.max(1, Math.min(end, samples.length) - start)
    result.push(Math.max(0.14, Math.min(1, avg)))
  }
  return result
}
