import { create } from 'zustand'

export type Theme = 'dark' | 'light'

const THEME_STORAGE_KEY = 'arcane-chat-theme'

function readInitialTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'dark'
  }
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') {
      return saved
    }
  } catch {
    return 'dark'
  }
  return 'dark'
}

export function applyThemeToDocument(theme: Theme): void {
  if (typeof document === 'undefined') {
    return
  }
  document.documentElement.setAttribute('data-theme', theme)
  const metaThemeColor = document.querySelector('meta[name="theme-color"]')
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme === 'dark' ? '#17212b' : '#ffffff')
  }
}

interface ThemeStoreState {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const initialTheme = readInitialTheme()
applyThemeToDocument(initialTheme)

export const useThemeStore = create<ThemeStoreState>((set) => ({
  theme: initialTheme,

  setTheme: (theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      void 0
    }
    applyThemeToDocument(theme)
    set({ theme })
  },

  toggleTheme: () =>
    set((state) => {
      const next: Theme = state.theme === 'dark' ? 'light' : 'dark'
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        void 0
      }
      applyThemeToDocument(next)
      return { theme: next }
    }),
}))
