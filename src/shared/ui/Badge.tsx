import type { ReactNode } from 'react'
import { cn } from '@/shared/lib'

type BadgeVariant = 'accent' | 'inverted' | 'muted' | 'danger'

export interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  accent: 'bg-tg-badge text-white',
  inverted: 'bg-white text-tg-active',
  muted: 'bg-tg-input text-tg-secondary',
  danger: 'bg-tg-danger text-white',
}

export function Badge({ children, variant = 'accent', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold leading-none tabular-nums',
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
