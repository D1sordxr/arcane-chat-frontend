import { useEffect, type ReactNode } from 'react'
import { applyThemeToDocument, useThemeStore } from '@/features/toggle-theme'

export interface ThemeProviderProps {
  children: ReactNode
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  return <>{children}</>
}
