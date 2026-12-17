import { Search, X } from 'lucide-react'
import { cn } from '@/shared/lib'

export interface ChatSearchInputProps {
  value: string
  onChange: (value: string) => void
  className?: string
}

export function ChatSearchInput({ value, onChange, className }: ChatSearchInputProps) {
  return (
    <div
      className={cn(
        'relative flex items-center h-9 rounded-full bg-tg-input border border-transparent focus-within:border-tg-accent/70 transition-colors px-3 gap-2',
        className,
      )}
    >
      <Search className="h-4 w-4 text-tg-muted shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Поиск"
        aria-label="Поиск по чатам"
        className="w-full bg-transparent text-sm text-tg-primary placeholder:text-tg-muted focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Очистить поиск"
          className="h-5 w-5 rounded-full inline-flex items-center justify-center text-tg-muted hover:text-tg-primary hover:bg-tg-hover transition-colors cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
