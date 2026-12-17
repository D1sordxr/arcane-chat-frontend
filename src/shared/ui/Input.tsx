import type { InputHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/shared/lib'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftSlot?: ReactNode
  rightSlot?: ReactNode
  containerClassName?: string
}

export function Input({
  label,
  error,
  hint,
  leftSlot,
  rightSlot,
  containerClassName,
  className,
  id,
  ...props
}: InputProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={id}
          className="text-xs font-medium text-tg-secondary tracking-wide"
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          'relative flex items-center rounded-xl bg-tg-input border transition-colors duration-150',
          error
            ? 'border-tg-danger focus-within:border-tg-danger'
            : 'border-transparent focus-within:border-tg-accent',
        )}
      >
        {leftSlot && (
          <div className="pl-3 text-tg-muted flex items-center shrink-0">{leftSlot}</div>
        )}
        <input
          id={id}
          className={cn(
            'w-full bg-transparent px-3.5 py-2.5 text-sm text-tg-primary placeholder:text-tg-muted focus:outline-none disabled:opacity-60',
            leftSlot && 'pl-2',
            rightSlot && 'pr-2',
            className,
          )}
          {...props}
        />
        {rightSlot && (
          <div className="pr-2.5 text-tg-muted flex items-center shrink-0">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-tg-danger leading-snug">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-tg-muted leading-snug">{hint}</p>
      ) : null}
    </div>
  )
}
