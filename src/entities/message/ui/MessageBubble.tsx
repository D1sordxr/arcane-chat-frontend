import { AlertCircle, Check, Clock, FileText, Film, RotateCcw } from 'lucide-react'
import { cn, formatMessageTime, getSenderNameColor } from '@/shared/lib'
import { Avatar } from '@/shared/ui'
import type { Message } from '../model/types'
import { VoiceMessagePlayer } from './VoiceMessagePlayer'

export interface MessageBubbleProps {
  message: Message
  isOutgoing: boolean
  isFirstInGroup: boolean
  isLastInGroup: boolean
  showSenderName: boolean
  showAvatar: boolean
  senderName?: string
  senderAvatarUrl?: string
  onRetry?: (message: Message) => void
}

export function MessageBubble({
  message,
  isOutgoing,
  isFirstInGroup,
  isLastInGroup,
  showSenderName,
  showAvatar,
  senderName,
  senderAvatarUrl,
  onRetry,
}: MessageBubbleProps) {
  const timeLabel = formatMessageTime(message.createdAt)
  const senderColor = getSenderNameColor(message.senderId)

  const bubbleRadiusClass = isOutgoing
    ? cn(
        'rounded-[15px]',
        !isFirstInGroup && 'rounded-tr-[5px]',
        !isLastInGroup ? 'rounded-br-[5px]' : 'rounded-br-[4px]',
      )
    : cn(
        'rounded-[15px]',
        !isFirstInGroup && 'rounded-tl-[5px]',
        !isLastInGroup ? 'rounded-bl-[5px]' : 'rounded-bl-[4px]',
      )

  const renderStatusIcon = () => {
    if (!isOutgoing) {
      return null
    }
    if (message.status === 'sending') {
      return <Clock className="h-3 w-3 text-tg-bubble-out-meta shrink-0" aria-label="Отправка" />
    }
    if (message.status === 'failed') {
      return <AlertCircle className="h-3.5 w-3.5 text-tg-danger shrink-0" aria-label="Ошибка отправки" />
    }
    return <Check className="h-3.5 w-3.5 text-tg-accent shrink-0" aria-label="Отправлено" />
  }

  return (
    <div
      className={cn(
        'flex items-end gap-2 px-3 sm:px-5',
        isOutgoing ? 'justify-end' : 'justify-start',
        isFirstInGroup ? 'mt-2.5' : 'mt-[3px]',
      )}
    >
      {!isOutgoing && showAvatar && (
        <div className="w-8 shrink-0 flex items-end">
          {isLastInGroup ? (
            <Avatar
              seed={message.senderId}
              name={senderName ?? 'User'}
              src={senderAvatarUrl || undefined}
              size="xs"
            />
          ) : null}
        </div>
      )}

      <div
        className={cn(
          'flex flex-col max-w-[82%] sm:max-w-[70%] lg:max-w-[62%]',
          isOutgoing ? 'items-end' : 'items-start',
        )}
      >
        <div
          className={cn(
            'relative px-3 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-colors',
            bubbleRadiusClass,
            isOutgoing
              ? 'bg-tg-bubble-out text-tg-bubble-out-text'
              : 'bg-tg-bubble-in text-tg-primary',
            message.status === 'failed' && 'ring-1 ring-tg-danger/70',
          )}
        >
          {isLastInGroup && (
            <svg
              aria-hidden="true"
              viewBox="0 0 11 20"
              className={cn(
                'absolute bottom-0 h-[18px] w-[10px] pointer-events-none',
                isOutgoing
                  ? '-right-[7px] text-tg-bubble-out'
                  : '-left-[7px] -scale-x-100 text-tg-bubble-in',
              )}
              fill="currentColor"
            >
              <path d="M0 0C0 10.5 4.2 16.8 11 20H0V0Z" />
            </svg>
          )}

          {showSenderName && isFirstInGroup && senderName && !isOutgoing && (
            <div
              className="text-xs font-semibold leading-tight mb-0.5 truncate"
              style={{ color: senderColor }}
            >
              {senderName}
            </div>
          )}

          {message.type === 'voice' && message.voice ? (
            <div>
              <VoiceMessagePlayer voice={message.voice} isOutgoing={isOutgoing} />
              <div className="flex items-center justify-end gap-1 mt-0.5 select-none">
                {message.isEdited && (
                  <span
                    className={cn(
                      'text-[10px]',
                      isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                    )}
                  >
                    изм.
                  </span>
                )}
                <span
                  className={cn(
                    'text-[11px] leading-none tabular-nums',
                    isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                  )}
                >
                  {timeLabel}
                </span>
                {renderStatusIcon()}
              </div>
            </div>
          ) : message.type === 'video' ? (
            <div className="flex items-center gap-2 text-sm py-0.5">
              <Film className="h-4 w-4 text-tg-accent shrink-0" />
              <span>{message.content || 'Видеосообщение'}</span>
              <span
                className={cn(
                  'ml-2 text-[11px] leading-none tabular-nums self-end',
                  isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                )}
              >
                {timeLabel}
              </span>
              {renderStatusIcon()}
            </div>
          ) : message.type === 'file' ? (
            <div className="flex items-center gap-2 text-sm py-0.5">
              <FileText className="h-4 w-4 text-tg-accent shrink-0" />
              <span>{message.content || 'Файл'}</span>
              <span
                className={cn(
                  'ml-2 text-[11px] leading-none tabular-nums self-end',
                  isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                )}
              >
                {timeLabel}
              </span>
              {renderStatusIcon()}
            </div>
          ) : (
            <div className="text-[14.5px] leading-[1.38] whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              <span>{message.content}</span>
              <span className="inline-flex items-center gap-1 float-right ml-2.5 mt-1.5 select-none">
                {message.isEdited && (
                  <span
                    className={cn(
                      'text-[10px] leading-none',
                      isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                    )}
                  >
                    изм.
                  </span>
                )}
                <span
                  className={cn(
                    'text-[11px] leading-none tabular-nums',
                    isOutgoing ? 'text-tg-bubble-out-meta' : 'text-tg-muted',
                  )}
                >
                  {timeLabel}
                </span>
                {renderStatusIcon()}
              </span>
            </div>
          )}
        </div>

        {message.status === 'failed' && (
          <div className="mt-1 flex items-center gap-2 text-xs text-tg-danger px-1">
            <span className="truncate max-w-[220px]">
              {message.error || 'Не отправлено'}
            </span>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="inline-flex items-center gap-1 font-medium text-tg-accent hover:underline cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                Повторить
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
