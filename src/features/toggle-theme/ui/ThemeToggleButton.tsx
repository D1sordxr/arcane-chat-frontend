import { Moon, Sun } from 'lucide-react'
import { Button, Tooltip } from '@/shared/ui'
import { useThemeStore } from '../model/store'

export interface ThemeToggleButtonProps {
  className?: string
  showLabel?: boolean
}

export function ThemeToggleButton({ className, showLabel = false }: ThemeToggleButtonProps) {
  const theme = useThemeStore((state) => state.theme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const isDark = theme === 'dark'
  const label = isDark ? 'Светлая тема' : 'Тёмная тема'

  if (showLabel) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-tg-primary hover:bg-tg-hover transition-colors cursor-pointer ${className ?? ''}`}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-tg-secondary" />
        ) : (
          <Moon className="h-4 w-4 text-tg-secondary" />
        )}
        <span>{label}</span>
      </button>
    )
  }

  return (
    <Tooltip label={label}>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label={label}
        className={className}
      >
        {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </Button>
    </Tooltip>
  )
}
