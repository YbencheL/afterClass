import type {
  AccentChoice,
  ResolvedTheme,
  ThemeMode,
  ThemePreferences,
  ThemePreset,
  ThemePresetId,
  ThemeTokens,
} from './theme.types'

export const THEME_STORAGE_KEY = 'afterclass.theme.v1'

export const DEFAULT_CUSTOM_HEX = '#b7a5e4'

export const DEFAULT_THEME_PREFERENCES: ThemePreferences = {
  mode: 'system',
  accent: 'lavender',
  customHex: DEFAULT_CUSTOM_HEX,
  tintedSurfaces: true,
  reduceMotion: false,
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'lavender',
    label: 'Lavender',
    description: 'Original shade',
    swatch: '#b7a5e4',
    swatchRing: '#6c58a1',
    seedHex: '#b7a5e4',
  },
  {
    id: 'iris',
    label: 'Iris',
    description: 'Soft periwinkle',
    swatch: '#a7b1e8',
    swatchRing: '#505fa8',
    seedHex: '#a7b1e8',
  },
  {
    id: 'sky',
    label: 'Sky',
    description: 'Powder blue',
    swatch: '#9ec2e6',
    swatchRing: '#3b6d9e',
    seedHex: '#9ec2e6',
  },
  {
    id: 'glacier',
    label: 'Glacier',
    description: 'Cool mist blue',
    swatch: '#99c8d9',
    swatchRing: '#356f85',
    seedHex: '#99c8d9',
  },
  {
    id: 'sage',
    label: 'Sage',
    description: 'Eucalyptus green',
    swatch: '#a3cbb8',
    swatchRing: '#3d745a',
    seedHex: '#a3cbb8',
  },
  {
    id: 'mint',
    label: 'Mint',
    description: 'Pastel seafoam',
    swatch: '#9ccbc4',
    swatchRing: '#337269',
    seedHex: '#9ccbc4',
  },
  {
    id: 'rose',
    label: 'Rose',
    description: 'Dusty pink',
    swatch: '#e0a9c3',
    swatchRing: '#914d6e',
    seedHex: '#e0a9c3',
  },
  {
    id: 'mauve',
    label: 'Mauve',
    description: 'Plum orchid',
    swatch: '#cfa4d9',
    swatchRing: '#7c4c88',
    seedHex: '#cfa4d9',
  },
  {
    id: 'peach',
    label: 'Peach',
    description: 'Muted apricot',
    swatch: '#e3bc9f',
    swatchRing: '#8f5b35',
    seedHex: '#e3bc9f',
  },
  {
    id: 'slate',
    label: 'Slate',
    description: 'Cool mist gray',
    swatch: '#b0aebf',
    swatchRing: '#59566e',
    seedHex: '#b0aebf',
  },
] as const

const PRESET_MAP: Record<ThemePresetId, ThemePreset> = Object.fromEntries(
  THEME_PRESETS.map((preset) => [preset.id, preset]),
) as Record<ThemePresetId, ThemePreset>

const VALID_MODES = new Set<ThemeMode>(['system', 'light', 'dark'])
const HEX_PATTERN = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

type HslColor = {
  h: number
  s: number
  l: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function wrapHue(hue: number): number {
  return ((hue % 360) + 360) % 360
}

export function isValidHex(value: string): boolean {
  return HEX_PATTERN.test(value.trim())
}

export function normalizeHex(value: string, fallback: string = DEFAULT_CUSTOM_HEX): string {
  const match = value.trim().match(HEX_PATTERN)
  if (!match) {
    return fallback.toLowerCase()
  }

  const raw = match[1].toLowerCase()
  if (raw.length === 3) {
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
  }

  return `#${raw}`
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHex(hex)
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const toByte = (channel: number) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0')
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`
}

function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const l = (max + min) / 2

  if (delta === 0) {
    return { h: 0, s: 0, l: l * 100 }
  }

  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min)
  let h = 0

  if (max === rn) {
    h = (gn - bn) / delta + (gn < bn ? 6 : 0)
  } else if (max === gn) {
    h = (bn - rn) / delta + 2
  } else {
    h = (rn - gn) / delta + 4
  }

  return {
    h: h * 60,
    s: s * 100,
    l: l * 100,
  }
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = wrapHue(h) / 360
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100

  if (sat === 0) {
    const channel = light * 255
    return [channel, channel, channel]
  }

  const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat
  const p = 2 * light - q

  const hueToChannel = (t: number) => {
    let wrapped = t
    if (wrapped < 0) wrapped += 1
    if (wrapped > 1) wrapped -= 1
    if (wrapped < 1 / 6) return p + (q - p) * 6 * wrapped
    if (wrapped < 1 / 2) return q
    if (wrapped < 2 / 3) return p + (q - p) * (2 / 3 - wrapped) * 6
    return p
  }

  return [hueToChannel(hue + 1 / 3) * 255, hueToChannel(hue) * 255, hueToChannel(hue - 1 / 3) * 255]
}

function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l)
  return rgbToHex(r, g, b)
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  const toLinear = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA)
  const lumB = relativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

function softenSaturation(hue: number, rawSaturation: number): number {
  // Neutral / near-gray inputs stay calm cool slate rather than gaining artificial chroma.
  if (rawSaturation < 10) {
    return clamp(rawSaturation, 4, 12)
  }

  // Yellow-to-lime hues appear much louder to the eye at equal HSL saturation.
  const isLoudBand = hue >= 45 && hue <= 165
  const softCap = isLoudBand ? 46 : 56

  if (rawSaturation <= 48) {
    return clamp(rawSaturation, 14, softCap)
  }

  return clamp(44 + (rawSaturation - 48) * 0.24, 14, softCap)
}

function tuneStrongHue(hue: number): number {
  // Pure yellows darken into muddy chartreuse unless nudged gently toward warm amber/ochre.
  if (hue >= 48 && hue <= 76) {
    return 38 + (hue - 48) * 0.45
  }
  return hue
}

function findAccessibleDarkerShade(
  hue: number,
  sat: number,
  startLight: number,
  backgrounds: string[],
  minRatio: number,
): string {
  let light = startLight
  let candidate = hslToHex(hue, sat, light)

  while (light > 14 && backgrounds.some((bg) => contrastRatio(candidate, bg) < minRatio)) {
    light -= 1
    candidate = hslToHex(hue, sat, light)
  }

  return candidate
}

function findAccessibleLighterShade(
  hue: number,
  sat: number,
  startLight: number,
  backgrounds: string[],
  minRatio: number,
): string {
  let light = startLight
  let candidate = hslToHex(hue, sat, light)

  while (light < 92 && backgrounds.some((bg) => contrastRatio(candidate, bg) < minRatio)) {
    light += 1
    candidate = hslToHex(hue, sat, light)
  }

  return candidate
}

function resolveSeedHex(accent: AccentChoice, customHex: string): string {
  if (accent === 'custom') {
    return normalizeHex(customHex, DEFAULT_CUSTOM_HEX)
  }
  return PRESET_MAP[accent]?.seedHex ?? DEFAULT_CUSTOM_HEX
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') {
    return mode
  }
  return getSystemTheme()
}

export function isThemePresetId(value: unknown): value is ThemePresetId {
  return typeof value === 'string' && value in PRESET_MAP
}

export function sanitizeThemePreferences(raw: unknown): ThemePreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_THEME_PREFERENCES }
  }

  const candidate = raw as Partial<Record<keyof ThemePreferences, unknown>>
  const mode: ThemeMode =
    typeof candidate.mode === 'string' && VALID_MODES.has(candidate.mode as ThemeMode)
      ? (candidate.mode as ThemeMode)
      : DEFAULT_THEME_PREFERENCES.mode

  const accent: AccentChoice =
    candidate.accent === 'custom' || isThemePresetId(candidate.accent)
      ? candidate.accent
      : DEFAULT_THEME_PREFERENCES.accent

  const customHex =
    typeof candidate.customHex === 'string' && isValidHex(candidate.customHex)
      ? normalizeHex(candidate.customHex)
      : DEFAULT_THEME_PREFERENCES.customHex

  const tintedSurfaces =
    typeof candidate.tintedSurfaces === 'boolean'
      ? candidate.tintedSurfaces
      : DEFAULT_THEME_PREFERENCES.tintedSurfaces

  const reduceMotion =
    typeof candidate.reduceMotion === 'boolean'
      ? candidate.reduceMotion
      : DEFAULT_THEME_PREFERENCES.reduceMotion

  return { mode, accent, customHex, tintedSurfaces, reduceMotion }
}

export function loadThemePreferences(): ThemePreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_THEME_PREFERENCES }
  }

  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (!raw) {
      return { ...DEFAULT_THEME_PREFERENCES }
    }
    return sanitizeThemePreferences(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_THEME_PREFERENCES }
  }
}

export function deriveThemeTokens(
  accent: AccentChoice,
  customHex: string,
  resolvedMode: ResolvedTheme,
  tintedSurfaces: boolean,
): ThemeTokens {
  const isOriginalLavender = accent === 'lavender'
  const seedHex = resolveSeedHex(accent, customHex)
  const [r, g, b] = hexToRgb(seedHex)
  const parsed = rgbToHsl(r, g, b)
  const isNeutral = parsed.s < 10

  // Preserve a subtle cool lavender-slate undertone for pure black/white/gray custom inputs.
  const baseHue = isNeutral ? 250 : parsed.h
  const softSat = softenSaturation(baseHue, parsed.s)
  const strongHue = isNeutral ? 250 : tuneStrongHue(baseHue)
  const tintFactor = tintedSurfaces ? 1 : 0

  if (resolvedMode === 'light') {
    const background = isOriginalLavender && tintedSurfaces
      ? '#edeaf8'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.65, 6, 36), 94.5)
        : '#f4f4f6'

    const surface = isOriginalLavender && tintedSurfaces
      ? '#f9f9fe'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.72, 6, 38), 98.8)
        : '#fafafa'

    const surfaceElevated = '#ffffff'
    const input = isOriginalLavender && tintedSurfaces
      ? '#f4f2fb'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.68, 6, 34), 96.6)
        : '#f2f2f5'

    const hover = tintedSurfaces
      ? hslToHex(baseHue, clamp(softSat * 0.68, 6, 36), 92.2)
      : '#ececf0'

    const primary = isOriginalLavender
      ? '#b7a5e4'
      : hslToHex(baseHue, softSat, clamp(parsed.l, 73, 79))

    const primaryHover = isOriginalLavender
      ? '#a793d9'
      : hslToHex(baseHue, clamp(softSat + 4, 8, 58), 69)

    const secondary = isOriginalLavender && tintedSurfaces
      ? '#e3dcf7'
      : hslToHex(baseHue, clamp(softSat * (tintedSurfaces ? 1.05 : 0.65), 8, 54), 91.5)

    const secondaryHover = tintedSurfaces
      ? hslToHex(baseHue, clamp(softSat * 0.98, 8, 52), 86.5)
      : hslToHex(baseHue, clamp(softSat * 0.65, 8, 36), 86.5)

    const border = isOriginalLavender && tintedSurfaces
      ? '#e5e1ed'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.48, 6, 26), 89.8)
        : '#e4e4e7'

    const borderStrong = tintedSurfaces
      ? hslToHex(baseHue, clamp(softSat * 0.52, 6, 28), 80.5)
      : '#d1d1d8'

    const strongSat = isNeutral ? 14 : clamp(softSat * 0.72, 24, 42)
    const onPrimary = '#ffffff'
    const primaryStrong = isOriginalLavender
      ? '#6c58a1'
      : findAccessibleDarkerShade(
          strongHue,
          strongSat,
          44,
          [onPrimary, surface, background],
          4.7,
        )
    const strongHsl = rgbToHsl(...hexToRgb(primaryStrong))
    const primaryStrongHover = hslToHex(strongHsl.h, clamp(strongHsl.s + 4, 12, 48), Math.max(16, strongHsl.l - 7))

    const text = isOriginalLavender && tintedSurfaces
      ? '#333333'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.14, 0, 8), 20)
        : '#2e2e34'

    const textStrong = tintedSurfaces
      ? hslToHex(baseHue, clamp(softSat * 0.28, 6, 18), 13.5)
      : '#18181b'

    const muted = isOriginalLavender && tintedSurfaces
      ? '#5f5c72'
      : findAccessibleDarkerShade(
          baseHue,
          tintedSurfaces ? clamp(softSat * 0.22, 5, 14) : 6,
          44,
          [background, surface, secondary],
          4.55,
        )

    const scrollbar = isOriginalLavender && tintedSurfaces
      ? '#a99ac5'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.45, 8, 28), 69)
        : '#b4b4be'

    const scrollbarHover = isOriginalLavender && tintedSurfaces
      ? '#8974ae'
      : tintedSurfaces
        ? hslToHex(baseHue, clamp(softSat * 0.48, 10, 32), 56)
        : '#8f8f9c'

    const overlayRgb = hslToRgb(baseHue, clamp(softSat * 0.35 * tintFactor, 4, 22), 14)
    const overlay = `rgba(${Math.round(overlayRgb[0])}, ${Math.round(overlayRgb[1])}, ${Math.round(overlayRgb[2])}, 0.46)`

    return {
      '--color-ac-primary': primary,
      '--color-ac-primary-hover': primaryHover,
      '--color-ac-primary-strong': primaryStrong,
      '--color-ac-primary-strong-hover': primaryStrongHover,
      '--color-ac-on-primary': onPrimary,
      '--color-ac-secondary': secondary,
      '--color-ac-secondary-hover': secondaryHover,
      '--color-ac-background': background,
      '--color-ac-surface': surface,
      '--color-ac-surface-elevated': surfaceElevated,
      '--color-ac-input': input,
      '--color-ac-hover': hover,
      '--color-ac-border': border,
      '--color-ac-border-strong': borderStrong,
      '--color-ac-text': text,
      '--color-ac-text-strong': textStrong,
      '--color-ac-muted': muted,
      '--color-ac-overlay': overlay,
      '--color-ac-scrollbar': scrollbar,
      '--color-ac-scrollbar-hover': scrollbarHover,
      '--color-ac-success': '#15803d',
      '--color-ac-danger': '#dc2626',
      '--color-ac-warning': '#b45309',
    }
  }

  // Dark mode: velvety muted charcoal tinted subtly with the active shade.
  const background = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.38, 6, 22), 9.5)
    : '#121215'

  const surface = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.36, 6, 20), 13.5)
    : '#1a1a1f'

  const surfaceElevated = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.34, 6, 20), 17.5)
    : '#232329'

  const input = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.36, 6, 20), 11.2)
    : '#15151a'

  const hover = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.34, 6, 20), 21.5)
    : '#2b2b33'

  const secondary = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.42, 8, 24), 22.5)
    : hslToHex(baseHue, clamp(softSat * 0.32, 6, 18), 22)

  const secondaryHover = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.46, 10, 26), 27.5)
    : hslToHex(baseHue, clamp(softSat * 0.36, 8, 20), 27)

  const border = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.28, 6, 18), 24)
    : '#2e2e36'

  const borderStrong = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.3, 8, 20), 33.5)
    : '#40404c'

  const darkAccentSat = isNeutral ? 14 : clamp(softSat * 0.88, 20, 48)
  const primary = hslToHex(baseHue, darkAccentSat, 74)
  const primaryHover = hslToHex(baseHue, clamp(darkAccentSat + 4, 14, 52), 80)

  const onPrimary = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.4, 8, 24), 10)
    : '#15151a'

  const primaryStrong = findAccessibleLighterShade(
    baseHue,
    isNeutral ? 14 : clamp(softSat * 0.94, 24, 52),
    75,
    [onPrimary, surface, surfaceElevated, background],
    5.2,
  )
  const strongHsl = rgbToHsl(...hexToRgb(primaryStrong))
  const primaryStrongHover = hslToHex(strongHsl.h, clamp(strongHsl.s + 4, 12, 56), Math.min(89, strongHsl.l + 6))

  const text = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.24, 4, 16), 89.5)
    : '#e4e4e7'

  const textStrong = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.28, 6, 20), 96)
    : '#f5f5f7'

  const muted = findAccessibleLighterShade(
    baseHue,
    tintedSurfaces ? clamp(softSat * 0.18, 4, 12) : 4,
    66,
    [background, surface, surfaceElevated, secondary],
    4.6,
  )

  const scrollbar = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.3, 6, 18), 38)
    : '#4b4b56'

  const scrollbarHover = tintedSurfaces
    ? hslToHex(baseHue, clamp(softSat * 0.34, 8, 22), 50)
    : '#666675'

  const overlayRgb = hslToRgb(baseHue, clamp(softSat * 0.32 * tintFactor, 4, 20), 4)
  const overlay = `rgba(${Math.round(overlayRgb[0])}, ${Math.round(overlayRgb[1])}, ${Math.round(overlayRgb[2])}, 0.68)`

  return {
    '--color-ac-primary': primary,
    '--color-ac-primary-hover': primaryHover,
    '--color-ac-primary-strong': primaryStrong,
    '--color-ac-primary-strong-hover': primaryStrongHover,
    '--color-ac-on-primary': onPrimary,
    '--color-ac-secondary': secondary,
    '--color-ac-secondary-hover': secondaryHover,
    '--color-ac-background': background,
    '--color-ac-surface': surface,
    '--color-ac-surface-elevated': surfaceElevated,
    '--color-ac-input': input,
    '--color-ac-hover': hover,
    '--color-ac-border': border,
    '--color-ac-border-strong': borderStrong,
    '--color-ac-text': text,
    '--color-ac-text-strong': textStrong,
    '--color-ac-muted': muted,
    '--color-ac-overlay': overlay,
    '--color-ac-scrollbar': scrollbar,
    '--color-ac-scrollbar-hover': scrollbarHover,
    '--color-ac-success': '#4ade80',
    '--color-ac-danger': '#f87171',
    '--color-ac-warning': '#fbbf24',
  }
}

export function applyThemeToDocument(
  preferences: ThemePreferences,
  resolvedTheme: ResolvedTheme,
): void {
  if (typeof document === 'undefined') {
    return
  }

  const root = document.documentElement
  const tokens = deriveThemeTokens(
    preferences.accent,
    preferences.customHex,
    resolvedTheme,
    preferences.tintedSurfaces,
  )

  root.dataset.theme = resolvedTheme
  root.dataset.accent = preferences.accent
  root.dataset.tintedSurfaces = String(preferences.tintedSurfaces)
  root.dataset.reduceMotion = String(preferences.reduceMotion)
  root.style.colorScheme = resolvedTheme

  for (const [name, value] of Object.entries(tokens)) {
    root.style.setProperty(name, value)
  }
}
