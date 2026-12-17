import type { ReactNode } from 'react'
import { cn } from '@/shared/lib'

export interface TooltipProps {
  label: string
  children: ReactNode
  position?: 'top' | 'bottom'
  className?: string
}

export function Tooltip({
  label,
  children,
  position = 'bottom',
  className,
}: TooltipProps) {
  return (
    <span className={cn('relative inline-flex group/tooltip', className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute left-1/2 -translate-x-1/2 z-40 whitespace-nowrap rounded-lg bg-tg-elevated border border-tg-border px-2.5 py-1 text-[11px] font-medium text-tg-primary shadow-lg opacity-0 transition-opacity duration-150 group-hover/tooltip:opacity-100',
          position === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
        )}
      >
        {label}
      </span>
    </span>
  )
}
