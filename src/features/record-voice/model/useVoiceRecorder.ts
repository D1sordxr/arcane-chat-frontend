import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import {
  isApiError,
  localizeApiErrorMessage,
  messagesApi,
  uploadPresignedBlob,
} from '@/shared/api'
import {
  cacheVoiceBlobUrl,
  generateUuid,
  normalizeContentType,
  pickSupportedAudioFormat,
  type SelectedAudioFormat,
} from '@/shared/lib'
import {
  applyMessageToChatList,
  chatsQueryKey,
  type ChatPreview,
} from '@/entities/chat'
import {
  fromRestMessage,
  messagesQueryKey,
  upsertMessageInInfiniteData,
  type MessagesPage,
} from '@/entities/message'

const MAX_VOICE_DURATION_SECONDS = 300
const MAX_VOICE_SIZE_BYTES = 10 * 1024 * 1024
const LIVE_BARS_COUNT = 28

export type VoiceRecorderPhase = 'idle' | 'recording' | 'uploading'

export function useVoiceRecorder(chatId: string, onSent?: () => void) {
  const queryClient = useQueryClient()
  const [phase, setPhase] = useState<VoiceRecorderPhase>('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [levels, setLevels] = useState<number[]>(() => Array(LIVE_BARS_COUNT).fill(0.15))
  const [error, setError] = useState<string | null>(null)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startedAtRef = useRef<number>(0)
  const cancelRequestedRef = useRef(false)
  const lastSampleAtRef = useRef(0)

  const cleanupHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
      analyserRef.current = null
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    recorderRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      cancelRequestedRef.current = true
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop()
        } catch {
          void 0
        }
      }
      cleanupHardware()
    }
  }, [cleanupHardware, chatId])

  const uploadAndSend = useCallback(
    async (blob: Blob, durationSeconds: number, format: SelectedAudioFormat) => {
      if (blob.size <= 0) {
        setError('Запись пустая, попробуйте ещё раз')
        setPhase('idle')
        return
      }
      if (blob.size > MAX_VOICE_SIZE_BYTES) {
        setError('Размер голосового сообщения превышает 10 МБ')
        setPhase('idle')
        return
      }

      setPhase('uploading')
      setError(null)
      const contentType = normalizeContentType(blob.type || format.contentType)

      try {
        const uploadMeta = await messagesApi.createVoiceUpload(chatId, {
          content_type: contentType,
          size_bytes: blob.size,
        })

        await uploadPresignedBlob(uploadMeta.upload_url, blob, contentType)

        cacheVoiceBlobUrl(uploadMeta.object_key, blob)

        const sendResponse = await messagesApi.sendVoiceMessage(chatId, {
          object_key: uploadMeta.object_key,
          duration_seconds: Math.min(MAX_VOICE_DURATION_SECONDS, Math.max(1, durationSeconds)),
          idempotency_key: generateUuid(),
        })

        const message = fromRestMessage(sendResponse.message)
        queryClient.setQueryData<InfiniteData<MessagesPage, string>>(
          messagesQueryKey(chatId),
          (existing) => upsertMessageInInfiniteData(existing, message),
        )
        queryClient.setQueryData<ChatPreview[]>(chatsQueryKey, (existing) => {
          const result = applyMessageToChatList(existing, message)
          return result.chats
        })
        onSent?.()
      } catch (err) {
        if (isApiError(err)) {
          setError(localizeApiErrorMessage(err))
        } else {
          setError('Не удалось отправить голосовое сообщение')
        }
      } finally {
        setPhase('idle')
        setElapsedSeconds(0)
        setLevels(Array(LIVE_BARS_COUNT).fill(0.15))
      }
    },
    [chatId, queryClient, onSent],
  )

  const startRecording = useCallback(async () => {
    if (phase !== 'idle') {
      return
    }
    setError(null)

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('Запись голоса не поддерживается в этом браузере')
      return
    }

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('Нет доступа к микрофону')
      return
    }

    const format = pickSupportedAudioFormat()
    streamRef.current = stream
    chunksRef.current = []
    cancelRequestedRef.current = false

    let recorder: MediaRecorder
    try {
      recorder = format.mimeType
        ? new MediaRecorder(stream, { mimeType: format.mimeType })
        : new MediaRecorder(stream)
    } catch {
      cleanupHardware()
      setError('Не удалось запустить запись аудио')
      return
    }

    recorderRef.current = recorder

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data)
      }
    }

    recorder.onstop = () => {
      const wasCanceled = cancelRequestedRef.current
      const elapsedMs = Date.now() - startedAtRef.current
      const durationSeconds = Math.max(1, Math.round(elapsedMs / 1000))
      const mimeType = recorder.mimeType || format.contentType
      const blob = new Blob(chunksRef.current, { type: mimeType })
      chunksRef.current = []
      cleanupHardware()

      if (wasCanceled) {
        setPhase('idle')
        setElapsedSeconds(0)
        setLevels(Array(LIVE_BARS_COUNT).fill(0.15))
        return
      }

      void uploadAndSend(blob, durationSeconds, format)
    }

    try {
      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      audioContextRef.current = audioContext
      analyserRef.current = analyser

      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const sampleLoop = (timestamp: number) => {
        if (!analyserRef.current) {
          return
        }
        if (timestamp - lastSampleAtRef.current >= 70) {
          lastSampleAtRef.current = timestamp
          analyserRef.current.getByteTimeDomainData(dataArray)
          let sumSquares = 0
          for (let i = 0; i < dataArray.length; i += 1) {
            const centered = (dataArray[i] - 128) / 128
            sumSquares += centered * centered
          }
          const rms = Math.sqrt(sumSquares / dataArray.length)
          const barHeight = Math.min(1, Math.max(0.14, rms * 3.4))
          setLevels((prev) => [...prev.slice(1), barHeight])
        }
        rafRef.current = requestAnimationFrame(sampleLoop)
      }
      rafRef.current = requestAnimationFrame(sampleLoop)
    } catch {
      void 0
    }

    startedAtRef.current = Date.now()
    setElapsedSeconds(0)
    setLevels(Array(LIVE_BARS_COUNT).fill(0.15))
    setPhase('recording')
    recorder.start(200)

    timerRef.current = setInterval(() => {
      const nextSeconds = Math.floor((Date.now() - startedAtRef.current) / 1000)
      setElapsedSeconds(nextSeconds)
      if (nextSeconds >= MAX_VOICE_DURATION_SECONDS && recorderRef.current?.state === 'recording') {
        recorderRef.current.stop()
      }
    }, 250)
  }, [phase, cleanupHardware, uploadAndSend])

  const cancelRecording = useCallback(() => {
    cancelRequestedRef.current = true
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    } else {
      cleanupHardware()
      setPhase('idle')
      setElapsedSeconds(0)
    }
  }, [cleanupHardware])

  const finishAndSend = useCallback(() => {
    cancelRequestedRef.current = false
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return {
    phase,
    elapsedSeconds,
    levels,
    error,
    startRecording,
    cancelRecording,
    finishAndSend,
    clearError,
  }
}
