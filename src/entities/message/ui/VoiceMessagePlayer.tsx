import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, VolumeX } from 'lucide-react'
import {
  cn,
  decodeWaveform,
  formatDuration,
  generateFallbackWaveform,
  resolveVoiceUrl,
} from '@/shared/lib'
import type { VoiceAttachment } from '../model/types'

export interface VoiceMessagePlayerProps {
  voice: VoiceAttachment
  isOutgoing: boolean
}

const WAVEFORM_BARS = 30

export function VoiceMessagePlayer({ voice, isOutgoing }: VoiceMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [resolvedDuration, setResolvedDuration] = useState(voice.durationSeconds)
  const [playbackError, setPlaybackError] = useState(false)

  const audioUrl = resolveVoiceUrl(voice.objectKey)

  const bars = useMemo(() => {
    const decoded = decodeWaveform(voice.waveform, WAVEFORM_BARS)
    if (decoded.length > 0) {
      return decoded
    }
    return generateFallbackWaveform(voice.objectKey, WAVEFORM_BARS)
  }, [voice.waveform, voice.objectKey])

  useEffect(() => {
    return () => {
      const audio = audioRef.current
      if (audio) {
        audio.pause()
        audio.src = ''
        audioRef.current = null
      }
    }
  }, [audioUrl])

  const ensureAudio = (): HTMLAudioElement | null => {
    if (!audioUrl) {
      return null
    }
    if (!audioRef.current) {
      const audio = new Audio(audioUrl)
      audio.preload = 'metadata'
      audio.addEventListener('timeupdate', () => {
        setCurrentTime(audio.currentTime)
      })
      audio.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setResolvedDuration(audio.duration)
        }
      })
      audio.addEventListener('ended', () => {
        setIsPlaying(false)
        setCurrentTime(0)
      })
      audio.addEventListener('error', () => {
        setIsPlaying(false)
        setPlaybackError(true)
      })
      audioRef.current = audio
    }
    return audioRef.current
  }

  const handleTogglePlay = async () => {
    if (!audioUrl) {
      return
    }
    setPlaybackError(false)
    const audio = ensureAudio()
    if (!audio) {
      return
    }
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
      return
    }
    try {
      await audio.play()
      setIsPlaying(true)
    } catch {
      setIsPlaying(false)
      setPlaybackError(true)
    }
  }

  const handleSeek = (barIndex: number) => {
    if (!audioUrl) {
      return
    }
    const audio = ensureAudio()
    if (!audio) {
      return
    }
    const total = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : Math.max(1, resolvedDuration)
    const targetTime = ((barIndex + 0.5) / bars.length) * total
    audio.currentTime = targetTime
    setCurrentTime(targetTime)
  }

  const totalDuration = Math.max(1, resolvedDuration || voice.durationSeconds)
  const progress = Math.min(1, currentTime / totalDuration)
  const activeBars = Math.round(progress * bars.length)
  const isUnavailable = !audioUrl || playbackError

  return (
    <div className="flex items-center gap-3 min-w-[220px] max-w-[280px] py-0.5">
      <button
        type="button"
        onClick={handleTogglePlay}
        disabled={!audioUrl}
        title={
          isUnavailable
            ? 'Аудио недоступно для воспроизведения (нужен VITE_MEDIA_BASE_URL)'
            : isPlaying
              ? 'Пауза'
              : 'Воспроизвести'
        }
        aria-label={isPlaying ? 'Пауза' : 'Воспроизвести голосовое сообщение'}
        className={cn(
          'h-10 w-10 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150',
          audioUrl
            ? 'bg-tg-accent text-white hover:scale-105 cursor-pointer'
            : 'bg-tg-muted/25 text-tg-secondary cursor-not-allowed',
        )}
      >
        {isUnavailable ? (
          <VolumeX className="h-4 w-4" />
        ) : isPlaying ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current translate-x-[1px]" />
        )}
      </button>

      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div
          className="flex items-center gap-[2px] h-7"
          role="slider"
          aria-label="Позиция воспроизведения"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalDuration)}
          aria-valuenow={Math.round(currentTime)}
        >
          {bars.map((amplitude, index) => {
            const isFilled = index < activeBars
            return (
              <button
                key={index}
                type="button"
                disabled={!audioUrl}
                onClick={() => handleSeek(index)}
                className={cn(
                  'flex-1 rounded-full transition-colors duration-100',
                  audioUrl ? 'cursor-pointer' : 'cursor-default',
                  isFilled
                    ? 'bg-tg-accent'
                    : isOutgoing
                      ? 'bg-tg-bubble-out-meta/45'
                      : 'bg-tg-muted/45',
                )}
                style={{
                  height: `${Math.max(20, Math.round(amplitude * 100))}%`,
                }}
              />
            )
          })}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
          <span className={cn('tabular-nums', isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-secondary')}>
            {isPlaying || currentTime > 0
              ? `${formatDuration(currentTime)} / ${formatDuration(totalDuration)}`
              : formatDuration(voice.durationSeconds)}
          </span>
          {isUnavailable && (
            <span className={cn('truncate text-[10px]', isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted')}>
              Аудио недоступно
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
