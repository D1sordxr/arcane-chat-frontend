import { useState } from 'react'
import { cn, getAvatarGradient, getInitials } from '@/shared/lib'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface AvatarProps {
  seed: string
  name: string
  src?: string
  size?: AvatarSize
  className?: string
}

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-2xl',
}

export function Avatar({ seed, name, src, size = 'md', className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const [from, to] = getAvatarGradient(seed)
  const initials = getInitials(name)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-full shrink-0 overflow-hidden font-semibold text-white select-none',
        sizeClasses[size],
        className,
      )}
      style={
        showImage
          ? undefined
          : {
              background: `linear-gradient(135deg, ${from}, ${to})`,
            }
      }
      aria-label={name}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  )
}
