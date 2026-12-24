export type ThemeMode = 'system' | 'light' | 'dark'

export type ThemePresetId =
  | 'lavender'
  | 'iris'
  | 'sky'
  | 'glacier'
  | 'sage'
  | 'mint'
  | 'rose'
  | 'mauve'
  | 'peach'
  | 'slate'

export type AccentChoice = ThemePresetId | 'custom'

export type ResolvedTheme = 'light' | 'dark'

export type ThemePreferences = {
  mode: ThemeMode
  accent: AccentChoice
  customHex: string
  tintedSurfaces: boolean
  reduceMotion: boolean
}

export type ThemePreset = {
  id: ThemePresetId
  label: string
  description: string
  swatch: string
  swatchRing: string
  seedHex: string
}

export type ThemeTokenName =
  | '--color-ac-primary'
  | '--color-ac-primary-hover'
  | '--color-ac-primary-strong'
  | '--color-ac-primary-strong-hover'
  | '--color-ac-on-primary'
  | '--color-ac-secondary'
  | '--color-ac-secondary-hover'
  | '--color-ac-background'
  | '--color-ac-surface'
  | '--color-ac-surface-elevated'
  | '--color-ac-input'
  | '--color-ac-hover'
  | '--color-ac-border'
  | '--color-ac-border-strong'
  | '--color-ac-text'
  | '--color-ac-text-strong'
  | '--color-ac-muted'
  | '--color-ac-overlay'
  | '--color-ac-scrollbar'
  | '--color-ac-scrollbar-hover'
  | '--color-ac-success'
  | '--color-ac-danger'
  | '--color-ac-warning'

export type ThemeTokens = Record<ThemeTokenName, string>

export type ThemeContextValue = {
  preferences: ThemePreferences
  activePreferences: ThemePreferences
  resolvedTheme: ResolvedTheme
  isPreviewing: boolean
  savePreferences: (next: ThemePreferences) => void
  previewPreferences: (next: ThemePreferences) => void
  cancelPreview: () => void
  resetPreferences: () => void
}
