import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext } from './ThemeContext'
import type { ResolvedTheme, ThemePreferences } from './theme.types'
import {
  DEFAULT_THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  loadThemePreferences,
  resolveThemeMode,
  sanitizeThemePreferences,
} from './themePalettes'

const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<ThemePreferences>(() => loadThemePreferences())
  const [preview, setPreview] = useState<ThemePreferences | null>(null)
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => resolveThemeMode('system'))

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return
    }

    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [])

  const activePreferences = preview ?? preferences
  const resolvedTheme: ResolvedTheme =
    activePreferences.mode === 'system' ? systemTheme : activePreferences.mode

  useLayoutEffect(() => {
    applyThemeToDocument(activePreferences, resolvedTheme)
  }, [activePreferences, resolvedTheme])

  const persistPreferences = useCallback((next: ThemePreferences) => {
    if (typeof window === 'undefined') {
      return
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage quota or privacy-mode errors gracefully.
    }
  }, [])

  const savePreferences = useCallback(
    (next: ThemePreferences) => {
      const sanitized = sanitizeThemePreferences(next)
      setPreferences(sanitized)
      setPreview(null)
      persistPreferences(sanitized)
    },
    [persistPreferences],
  )

  const previewPreferences = useCallback((next: ThemePreferences) => {
    setPreview(sanitizeThemePreferences(next))
  }, [])

  const cancelPreview = useCallback(() => {
    setPreview(null)
  }, [])

  const resetPreferences = useCallback(() => {
    const defaults = { ...DEFAULT_THEME_PREFERENCES }
    setPreferences(defaults)
    setPreview(null)
    persistPreferences(defaults)
  }, [persistPreferences])

  const value = useMemo(
    () => ({
      preferences,
      activePreferences,
      resolvedTheme,
      isPreviewing: preview !== null,
      savePreferences,
      previewPreferences,
      cancelPreview,
      resetPreferences,
    }),
    [
      preferences,
      activePreferences,
      resolvedTheme,
      preview,
      savePreferences,
      previewPreferences,
      cancelPreview,
      resetPreferences,
    ],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
