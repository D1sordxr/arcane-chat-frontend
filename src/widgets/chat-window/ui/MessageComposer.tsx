import { useRef, useState, type KeyboardEvent } from 'react'
import { Mic, SendHorizontal, X } from 'lucide-react'
import { cn } from '@/shared/lib'
import { Button, Tooltip } from '@/shared/ui'
import { useVoiceRecorder, VoiceRecorderBar } from '@/features/record-voice'
import { useSendTextMessage } from '@/features/send-message'

export interface MessageComposerProps {
  chatId: string
  onMessageSent?: () => void
}

const MAX_MESSAGE_LENGTH = 4096

export function MessageComposer({ chatId, onMessageSent }: MessageComposerProps) {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const { sendText } = useSendTextMessage(chatId)
  const recorder = useVoiceRecorder(chatId, onMessageSent)

  const resizeTextarea = (element: HTMLTextAreaElement) => {
    element.style.height = 'auto'
    element.style.height = `${Math.min(144, element.scrollHeight)}px`
  }

  const handleSendText = () => {
    if (!text.trim()) {
      return
    }
    const dispatched = sendText(text)
    if (dispatched) {
      setText('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
        textareaRef.current.focus()
      }
      onMessageSent?.()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSendText()
    }
  }

  const hasText = text.trim().length > 0
  const showCharCount = text.length > 3600

  return (
    <div className="shrink-0 bg-tg-surface/95 backdrop-blur-sm border-t border-tg-border px-3 sm:px-5 py-2.5">
      <div className="max-w-3xl mx-auto">
        {recorder.error && (
          <div
            role="alert"
            className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-tg-danger/12 border border-tg-danger/35 px-3 py-1.5 text-xs text-tg-danger"
          >
            <span>{recorder.error}</span>
            <button
              type="button"
              onClick={recorder.clearError}
              aria-label="Скрыть ошибку"
              className="p-0.5 hover:opacity-75 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {recorder.phase !== 'idle' ? (
          <VoiceRecorderBar
            phase={recorder.phase}
            elapsedSeconds={recorder.elapsedSeconds}
            levels={recorder.levels}
            onCancel={recorder.cancelRecording}
            onSend={recorder.finishAndSend}
          />
        ) : (
          <div className="flex items-end gap-2">
            <div className="flex-1 relative flex items-end rounded-2xl bg-tg-input border border-transparent focus-within:border-tg-accent/60 transition-colors px-3.5 py-2">
              <textarea
                ref={textareaRef}
                rows={1}
                value={text}
                maxLength={MAX_MESSAGE_LENGTH}
                onChange={(event) => {
                  setText(event.target.value)
                  resizeTextarea(event.target)
                }}
                onKeyDown={handleKeyDown}
                placeholder="Написать сообщение..."
                aria-label="Текст сообщения"
                className="w-full resize-none bg-transparent text-[14.5px] leading-5 text-tg-primary placeholder:text-tg-muted focus:outline-none max-h-36 overflow-y-auto"
              />
              {showCharCount && (
                <span
                  className={cn(
                    'ml-2 text-[10px] tabular-nums shrink-0 pb-0.5',
                    text.length >= MAX_MESSAGE_LENGTH ? 'text-tg-danger' : 'text-tg-muted',
                  )}
                >
                  {text.length}/{MAX_MESSAGE_LENGTH}
                </span>
              )}
            </div>

            {hasText ? (
              <Tooltip label="Отправить (Enter)" position="top">
                <Button
                  variant="primary"
                  size="icon"
                  onClick={handleSendText}
                  aria-label="Отправить сообщение"
                  className="h-10 w-10 shrink-0"
                >
                  <SendHorizontal className="h-[18px] w-[18px]" />
                </Button>
              </Tooltip>
            ) : (
              <Tooltip label="Голосовое сообщение" position="top">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void recorder.startRecording()}
                  aria-label="Записать голосовое сообщение"
                  className="h-10 w-10 shrink-0 text-tg-secondary hover:text-tg-accent hover:bg-tg-accent/12"
                >
                  <Mic className="h-5 w-5" />
                </Button>
              </Tooltip>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
