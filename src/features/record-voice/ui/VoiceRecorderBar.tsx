import { SendHorizontal, Trash2 } from 'lucide-react'
import { formatDuration } from '@/shared/lib'
import { Button, Spinner } from '@/shared/ui'
import type { VoiceRecorderPhase } from '../model/useVoiceRecorder'

export interface VoiceRecorderBarProps {
  phase: VoiceRecorderPhase
  elapsedSeconds: number
  levels: readonly number[]
  onCancel: () => void
  onSend: () => void
}

export function VoiceRecorderBar({
  phase,
  elapsedSeconds,
  levels,
  onCancel,
  onSend,
}: VoiceRecorderBarProps) {
  const isUploading = phase === 'uploading'

  return (
    <div className="flex items-center gap-3 w-full">
      <Button
        variant="ghost"
        size="icon"
        onClick={onCancel}
        disabled={isUploading}
        aria-label="Отменить запись"
        className="text-tg-danger hover:text-tg-danger hover:bg-tg-danger/12 shrink-0"
      >
        <Trash2 className="h-[18px] w-[18px]" />
      </Button>

      <div className="flex-1 min-w-0 flex items-center gap-3 h-10 px-3.5 rounded-2xl bg-tg-input">
        <span className="h-2.5 w-2.5 rounded-full bg-tg-danger animate-pulse shrink-0" />
        <span className="text-sm font-medium text-tg-primary tabular-nums shrink-0">
          {formatDuration(elapsedSeconds)}
        </span>

        {isUploading ? (
          <div className="flex items-center gap-2 text-xs text-tg-secondary">
            <Spinner size="sm" />
            <span>Отправка голосового...</span>
          </div>
        ) : (
          <div
            className="flex-1 flex items-center gap-[2px] h-6 overflow-hidden"
            aria-hidden="true"
          >
            {levels.map((level, index) => (
              <span
                key={index}
                className="flex-1 rounded-full bg-tg-accent/80 transition-[height] duration-75"
                style={{ height: `${Math.max(18, Math.round(level * 100))}%` }}
              />
            ))}
          </div>
        )}
      </div>

      <Button
        variant="primary"
        size="icon"
        onClick={onSend}
        disabled={isUploading}
        loading={isUploading}
        aria-label="Отправить голосовое сообщение"
        className="h-10 w-10 shrink-0"
      >
        {!isUploading && <SendHorizontal className="h-[18px] w-[18px]" />}
      </Button>
    </div>
  )
}
