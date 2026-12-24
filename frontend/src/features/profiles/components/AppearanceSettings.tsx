import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { useTheme } from '../../../shared/theme/useTheme'
import type {
  ThemeMode,
  ThemePreferences,
  ThemePresetId,
  ThemeTokens,
} from '../../../shared/theme/theme.types'
import {
  DEFAULT_THEME_PREFERENCES,
  THEME_PRESETS,
  deriveThemeTokens,
  isValidHex,
  normalizeHex,
} from '../../../shared/theme/themePalettes'
import { useToast } from '../../../shared/ui/useToast'

type AppearanceSettingsProps = {
  onDirtyChange?: (dirty: boolean) => void
  onHexErrorChange?: (hasError: boolean) => void
}

const THEME_MODES: readonly {
  value: ThemeMode
  label: string
  description: string
}[] = [
  {
    value: 'system',
    label: 'System preference',
    description: 'Matches your device automatically',
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Bright and soft daytime palette',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare palette for dim spaces',
  },
] as const

function arePreferencesEqual(a: ThemePreferences, b: ThemePreferences): boolean {
  return (
    a.mode === b.mode &&
    a.accent === b.accent &&
    normalizeHex(a.customHex) === normalizeHex(b.customHex) &&
    a.tintedSurfaces === b.tintedSurfaces &&
    a.reduceMotion === b.reduceMotion
  )
}

function formatHexDisplay(hex: string): string {
  return normalizeHex(hex).replace(/^#/, '').toUpperCase()
}

function MiniDashboardCanvas({ tokens }: { tokens: ThemeTokens }) {
  const bg = tokens['--color-ac-background']
  const surface = tokens['--color-ac-surface-elevated']
  const secondary = tokens['--color-ac-secondary']
  const border = tokens['--color-ac-border']
  const primary = tokens['--color-ac-primary']
  const primaryStrong = tokens['--color-ac-primary-strong']
  const textStrong = tokens['--color-ac-text-strong']
  const muted = tokens['--color-ac-muted']

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden"
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      {/* Top chrome bar */}
      <div
        className="flex h-6 shrink-0 items-center justify-between border-b px-2.5"
        style={{ backgroundColor: secondary, borderColor: border }}
      >
        <div className="flex items-center gap-1">
          <span className="size-1.5 rounded-full" style={{ backgroundColor: primaryStrong }} />
          <span className="size-1.5 rounded-full opacity-45" style={{ backgroundColor: muted }} />
          <span className="size-1.5 rounded-full opacity-30" style={{ backgroundColor: muted }} />
        </div>
        <div className="h-2 w-12 rounded-full opacity-35" style={{ backgroundColor: muted }} />
        <div className="size-2.5 rounded-full" style={{ backgroundColor: primary }} />
      </div>

      {/* Main layout */}
      <div className="flex min-h-0 flex-1 gap-2 p-2.5">
        {/* Mini sidebar */}
        <div
          className="flex w-[26%] shrink-0 flex-col gap-1.5 rounded-lg border p-1.5"
          style={{ backgroundColor: surface, borderColor: border }}
        >
          <div
            className="flex items-center gap-1 rounded px-1 py-1"
            style={{ backgroundColor: secondary }}
          >
            <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: primaryStrong }} />
            <span
              className="h-1.5 flex-1 rounded-full opacity-80"
              style={{ backgroundColor: primaryStrong }}
            />
          </div>
          <div className="flex items-center gap-1 px-1 py-0.5">
            <span className="size-1.5 shrink-0 rounded-full opacity-35" style={{ backgroundColor: muted }} />
            <span className="h-1.5 flex-1 rounded-full opacity-25" style={{ backgroundColor: muted }} />
          </div>
          <div className="flex items-center gap-1 px-1 py-0.5">
            <span className="size-1.5 shrink-0 rounded-full opacity-35" style={{ backgroundColor: muted }} />
            <span className="h-1.5 w-3/4 rounded-full opacity-25" style={{ backgroundColor: muted }} />
          </div>
          <div className="mt-auto h-3 rounded-md opacity-45" style={{ backgroundColor: primary }} />
        </div>

        {/* Mini content area */}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {/* Header card */}
          <div
            className="flex items-center justify-between gap-2 rounded-lg border px-2 py-2"
            style={{ backgroundColor: surface, borderColor: border }}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div
                className="h-2 w-3/4 rounded-full opacity-80"
                style={{ backgroundColor: textStrong }}
              />
              <div className="h-1.5 w-1/2 rounded-full opacity-35" style={{ backgroundColor: muted }} />
            </div>
            <div
              className="h-4 w-9 shrink-0 rounded-md"
              style={{ backgroundColor: primaryStrong }}
            />
          </div>

          {/* Two mini content tiles */}
          <div className="grid flex-1 grid-cols-2 gap-1.5">
            <div
              className="flex flex-col justify-between rounded-lg border p-1.5"
              style={{ backgroundColor: surface, borderColor: border }}
            >
              <div className="h-1.5 w-2/3 rounded-full opacity-60" style={{ backgroundColor: primaryStrong }} />
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full opacity-25" style={{ backgroundColor: muted }} />
                <div className="h-1.5 w-4/5 rounded-full opacity-20" style={{ backgroundColor: muted }} />
              </div>
            </div>
            <div
              className="flex flex-col justify-between rounded-lg border p-1.5"
              style={{ backgroundColor: secondary, borderColor: border }}
            >
              <div className="h-1.5 w-1/2 rounded-full opacity-65" style={{ backgroundColor: textStrong }} />
              <div className="flex items-center gap-1">
                <span className="h-3 flex-1 rounded" style={{ backgroundColor: primary }} />
                <span className="size-3 shrink-0 rounded" style={{ backgroundColor: surface }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function ThemeModePreviewCard({
  mode,
  lightTokens,
  darkTokens,
}: {
  mode: ThemeMode
  lightTokens: ThemeTokens
  darkTokens: ThemeTokens
}) {
  if (mode === 'light') {
    return (
      <div className="h-[118px] w-full overflow-hidden rounded-lg">
        <MiniDashboardCanvas tokens={lightTokens} />
      </div>
    )
  }

  if (mode === 'dark') {
    return (
      <div className="h-[118px] w-full overflow-hidden rounded-lg">
        <MiniDashboardCanvas tokens={darkTokens} />
      </div>
    )
  }

  return (
    <div className="relative h-[118px] w-full overflow-hidden rounded-lg">
      {/* Light base on left */}
      <div
        className="absolute inset-0"
        style={{ clipPath: 'inset(0 50% 0 0)' }}
      >
        <MiniDashboardCanvas tokens={lightTokens} />
      </div>
      {/* Dark overlay on right */}
      <div
        className="absolute inset-0"
        style={{ clipPath: 'inset(0 0 0 50%)' }}
      >
        <MiniDashboardCanvas tokens={darkTokens} />
      </div>
      {/* Crisp center divider */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ac-border-strong/80"
      />
    </div>
  )
}

function ToggleSwitch({
  checked,
  onChange,
  labelledBy,
  describedBy,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  labelledBy: string
  describedBy: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={() => onChange(!checked)}
      className={`cursor-pointer relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-transparent p-0.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong motion-reduce:transition-none ${
        checked ? 'bg-ac-primary-strong' : 'bg-ac-border-strong'
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block size-5 rounded-full shadow-sm transition-transform motion-reduce:transition-none ${
          checked ? 'translate-x-5 bg-ac-on-primary' : 'translate-x-0.5 bg-white'
        }`}
      />
    </button>
  )
}

export default function AppearanceSettings({
  onDirtyChange,
  onHexErrorChange,
}: AppearanceSettingsProps) {
  const {
    preferences,
    activePreferences,
    resolvedTheme,
    savePreferences,
    previewPreferences,
    cancelPreview,
    resetPreferences,
  } = useTheme()
  const { showToast } = useToast()

  const [customHexDraft, setCustomHexDraft] = useState<string | null>(null)
  const [hexError, setHexError] = useState('')
  const swatchRefs = useRef<Array<HTMLButtonElement | null>>([])
  const modeRefs = useRef<Array<HTMLButtonElement | null>>([])
  const hexInputRef = useRef<HTMLInputElement>(null)

  const headingId = useId()
  const accentLabelId = useId()
  const customHexInputId = useId()
  const customHexErrorId = useId()
  const customHexHintId = useId()
  const themeLabelId = useId()
  const tintedTitleId = useId()
  const tintedDescId = useId()
  const motionTitleId = useId()
  const motionDescId = useId()

  const hexInput = customHexDraft ?? formatHexDisplay(activePreferences.customHex)
  const hasHexError = hexError.length > 0
  const hasUnsavedPreferences = !arePreferencesEqual(activePreferences, preferences)
  const isDirty = hasUnsavedPreferences || hasHexError
  const isAtDefault =
    arePreferencesEqual(preferences, DEFAULT_THEME_PREFERENCES) &&
    arePreferencesEqual(activePreferences, DEFAULT_THEME_PREFERENCES) &&
    !hasHexError

  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    onHexErrorChange?.(hasHexError)
  }, [hasHexError, onHexErrorChange])

  useEffect(() => {
    return () => {
      onDirtyChange?.(false)
      onHexErrorChange?.(false)
    }
  }, [onDirtyChange, onHexErrorChange])

  const lightPreviewTokens = useMemo(
    () =>
      deriveThemeTokens(
        activePreferences.accent,
        activePreferences.customHex,
        'light',
        activePreferences.tintedSurfaces,
      ),
    [activePreferences.accent, activePreferences.customHex, activePreferences.tintedSurfaces],
  )

  const darkPreviewTokens = useMemo(
    () =>
      deriveThemeTokens(
        activePreferences.accent,
        activePreferences.customHex,
        'dark',
        activePreferences.tintedSurfaces,
      ),
    [activePreferences.accent, activePreferences.customHex, activePreferences.tintedSurfaces],
  )

  const selectedPreset =
    activePreferences.accent === 'custom'
      ? null
      : (THEME_PRESETS.find((preset) => preset.id === activePreferences.accent) ?? THEME_PRESETS[0])

  const activeHarmonizedSwatch =
    resolvedTheme === 'dark'
      ? darkPreviewTokens['--color-ac-primary']
      : lightPreviewTokens['--color-ac-primary']

  const normalizedCustomHex = normalizeHex(activePreferences.customHex)

  function applyDraft(next: ThemePreferences) {
    if (arePreferencesEqual(next, preferences)) {
      cancelPreview()
      return
    }
    previewPreferences(next)
  }

  function handleSelectPreset(id: ThemePresetId) {
    setHexError('')
    setCustomHexDraft(null)
    applyDraft({
      ...activePreferences,
      accent: id,
    })
  }

  function handleHexTextChange(raw: string) {
    const cleaned = raw.replace(/^#/, '').slice(0, 6)
    setCustomHexDraft(cleaned.toUpperCase())

    if (cleaned.length === 0) {
      setHexError('Enter a 3- or 6-digit hex color.')
      return
    }

    if (isValidHex(cleaned)) {
      const normalized = normalizeHex(cleaned)
      setHexError('')
      applyDraft({
        ...activePreferences,
        accent: 'custom',
        customHex: normalized,
      })
      return
    }

    if (/^[0-9a-fA-F]*$/.test(cleaned)) {
      setHexError('Enter a 3- or 6-digit hex color.')
    } else {
      setHexError('Use hex characters 0–9 and A–F only.')
    }
  }

  function handleHexBlur() {
    if (!hasHexError) {
      setCustomHexDraft(null)
    }
  }

  function handleColorPickerChange(value: string) {
    if (!isValidHex(value)) return
    const normalized = normalizeHex(value)
    setHexError('')
    setCustomHexDraft(null)
    applyDraft({
      ...activePreferences,
      accent: 'custom',
      customHex: normalized,
    })
  }

  function handleSelectMode(mode: ThemeMode) {
    applyDraft({
      ...activePreferences,
      mode,
    })
  }

  function handleToggleTintedSurfaces(next: boolean) {
    applyDraft({
      ...activePreferences,
      tintedSurfaces: next,
    })
  }

  function handleToggleReduceMotion(next: boolean) {
    applyDraft({
      ...activePreferences,
      reduceMotion: next,
    })
  }

  function handleSwatchKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let targetIndex = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      targetIndex = (index + 1) % THEME_PRESETS.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      targetIndex = (index - 1 + THEME_PRESETS.length) % THEME_PRESETS.length
    } else if (event.key === 'Home') {
      targetIndex = 0
    } else if (event.key === 'End') {
      targetIndex = THEME_PRESETS.length - 1
    }

    if (targetIndex === -1) return
    event.preventDefault()
    const targetPreset = THEME_PRESETS[targetIndex]
    handleSelectPreset(targetPreset.id)
    swatchRefs.current[targetIndex]?.focus()
  }

  function handleModeKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let targetIndex = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      targetIndex = (index + 1) % THEME_MODES.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      targetIndex = (index - 1 + THEME_MODES.length) % THEME_MODES.length
    } else if (event.key === 'Home') {
      targetIndex = 0
    } else if (event.key === 'End') {
      targetIndex = THEME_MODES.length - 1
    }

    if (targetIndex === -1) return
    event.preventDefault()
    const targetMode = THEME_MODES[targetIndex]
    handleSelectMode(targetMode.value)
    modeRefs.current[targetIndex]?.focus()
  }

  function handleCancel() {
    setHexError('')
    setCustomHexDraft(null)
    cancelPreview()
    onDirtyChange?.(false)
    onHexErrorChange?.(false)
  }

  function handleReset() {
    setHexError('')
    setCustomHexDraft(null)
    resetPreferences()
    onDirtyChange?.(false)
    onHexErrorChange?.(false)
    showToast({ message: 'Appearance reset to default.', variant: 'info' })
  }

  function handleSave() {
    if (hasHexError) {
      hexInputRef.current?.focus()
      return
    }
    if (!hasUnsavedPreferences) return
    setCustomHexDraft(null)
    savePreferences(activePreferences)
    onDirtyChange?.(false)
    onHexErrorChange?.(false)
    showToast({ message: 'Appearance settings saved.', variant: 'success' })
  }

  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto max-w-[920px] rounded-2xl border border-ac-border bg-ac-surface-elevated p-5 shadow-sm sm:p-7"
    >
      <form
        id="appearance-settings-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          handleSave()
        }}
      >
        {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ac-border pb-5">
        <div>
          <h3 id={headingId} className="text-xl font-semibold text-ac-text-strong sm:text-2xl">
            Appearance
          </h3>
          <p className="mt-1 text-sm text-ac-muted">
            Change how After Class looks and feels in your browser.
          </p>
        </div>

        {isDirty && (
          <span
            role="status"
            className="inline-flex items-center gap-2 rounded-full border border-ac-border-strong bg-ac-secondary px-3 py-1 text-xs font-medium text-ac-text-strong"
          >
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-ac-primary-strong"
            />
            Previewing unsaved changes
          </span>
        )}
      </div>

      {/* Accent color */}
      <div className="border-b border-ac-border py-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xs shrink-0">
            <h4 id={accentLabelId} className="text-base font-semibold text-ac-text-strong">
              Accent color
            </h4>
            <p className="mt-1 text-sm text-ac-muted">
              Choose a soft shade that keeps After Class feeling familiar.
            </p>
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
              {/* Preset swatches */}
              <div
                role="radiogroup"
                aria-labelledby={accentLabelId}
                className="flex flex-wrap items-center gap-2.5"
              >
                {THEME_PRESETS.map((preset, index) => {
                  const isSelected = activePreferences.accent === preset.id
                  return (
                    <button
                      key={preset.id}
                      ref={(element) => {
                        swatchRefs.current[index] = element
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${preset.label}: ${preset.description}`}
                      title={`${preset.label} — ${preset.description}`}
                      tabIndex={
                        isSelected || (activePreferences.accent === 'custom' && index === 0)
                          ? 0
                          : -1
                      }
                      onClick={() => handleSelectPreset(preset.id)}
                      onKeyDown={(event) => handleSwatchKeyDown(event, index)}
                      style={{
                        backgroundColor: preset.swatch,
                        boxShadow: isSelected
                          ? `0 0 0 2px var(--color-ac-surface-elevated), 0 0 0 4px ${preset.swatchRing}`
                          : undefined,
                      }}
                      className={`cursor-pointer relative grid size-9 shrink-0 place-items-center rounded-full border border-black/10 transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong motion-reduce:transition-none ${
                        isSelected ? 'scale-105' : ''
                      }`}
                    >
                      {isSelected && (
                        <Check
                          size={16}
                          strokeWidth={3}
                          aria-hidden="true"
                          className="text-slate-900/85"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Custom color input */}
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor={customHexInputId}
                  className="text-sm font-medium text-ac-text"
                >
                  Custom
                </label>
                <div
                  className={`inline-flex h-10 items-center gap-2 rounded-xl border bg-ac-input px-2.5 transition-colors focus-within:border-ac-primary-strong focus-within:ring-2 focus-within:ring-ac-primary/35 ${
                    hasHexError
                      ? 'border-ac-danger'
                      : activePreferences.accent === 'custom'
                        ? 'border-ac-primary-strong'
                        : 'border-ac-border-strong'
                  }`}
                >
                  <span
                    className="relative grid size-6 shrink-0 place-items-center overflow-hidden rounded-full border border-black/15"
                    style={{
                      backgroundColor:
                        activePreferences.accent === 'custom'
                          ? activeHarmonizedSwatch
                          : normalizedCustomHex,
                    }}
                    title="Pick a custom color"
                  >
                    <input
                      type="color"
                      aria-label="Pick a custom accent color"
                      value={normalizedCustomHex}
                      onChange={(event) => handleColorPickerChange(event.target.value)}
                      className="cursor-pointer absolute inset-0 h-full w-full opacity-0"
                    />
                  </span>
                  <span aria-hidden="true" className="select-none text-sm font-medium text-ac-muted">
                    #
                  </span>
                  <input
                    ref={hexInputRef}
                    id={customHexInputId}
                    type="text"
                    inputMode="text"
                    spellCheck={false}
                    autoComplete="off"
                    value={hexInput}
                    maxLength={7}
                    aria-invalid={hasHexError}
                    aria-describedby={
                      hasHexError ? `${customHexErrorId} ${customHexHintId}` : customHexHintId
                    }
                    placeholder="B7A5E4"
                    onChange={(event) => handleHexTextChange(event.target.value)}
                    onBlur={handleHexBlur}
                    className="w-[74px] bg-transparent font-mono text-sm font-medium uppercase text-ac-text-strong placeholder:text-ac-muted/60 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Active selection readout + validation/softening helper */}
            <div className="flex flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2 text-sm text-ac-text">
                <span
                  aria-hidden="true"
                  className="inline-block size-3 rounded-full border border-black/10"
                  style={{
                    backgroundColor: selectedPreset ? selectedPreset.swatch : activeHarmonizedSwatch,
                  }}
                />
                {selectedPreset ? (
                  <span>
                    <strong className="font-semibold text-ac-text-strong">
                      {selectedPreset.label}
                    </strong>{' '}
                    <span className="text-ac-muted">— {selectedPreset.description}</span>
                  </span>
                ) : (
                  <span>
                    <strong className="font-semibold text-ac-text-strong">Custom</strong>{' '}
                    <span className="text-ac-muted">
                      — {normalizedCustomHex.toUpperCase()} (softened to match After Class)
                    </span>
                  </span>
                )}
              </p>

              {hasHexError ? (
                <p id={customHexErrorId} role="alert" className="text-xs font-medium text-ac-danger">
                  {hexError}
                </p>
              ) : null}

              <p id={customHexHintId} className="text-xs text-ac-muted">
                Custom colors are automatically softened to match After Class&apos;s aesthetic.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interface theme */}
      <div className="border-b border-ac-border py-6">
        <div className="mb-4">
          <h4 id={themeLabelId} className="text-base font-semibold text-ac-text-strong">
            Interface theme
          </h4>
          <p className="mt-1 text-sm text-ac-muted">
            Select light, dark, or match your device automatically.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-labelledby={themeLabelId}
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {THEME_MODES.map((option, index) => {
            const isSelected = activePreferences.mode === option.value
            return (
              <button
                key={option.value}
                ref={(element) => {
                  modeRefs.current[index] = element
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => handleSelectMode(option.value)}
                onKeyDown={(event) => handleModeKeyDown(event, index)}
                className="cursor-pointer group flex flex-col gap-2.5 text-left focus-visible:outline-none"
              >
                <div
                  className={`overflow-hidden rounded-xl border-2 p-1.5 transition-all group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ac-primary-strong motion-reduce:transition-none ${
                    isSelected
                      ? 'border-ac-primary-strong bg-ac-secondary/60 shadow-sm'
                      : 'border-ac-border bg-ac-surface hover:border-ac-border-strong'
                  }`}
                >
                  <ThemeModePreviewCard
                    mode={option.value}
                    lightTokens={lightPreviewTokens}
                    darkTokens={darkPreviewTokens}
                  />
                </div>

                <div className="flex items-center gap-2.5 px-1">
                  <span
                    aria-hidden="true"
                    className={`grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors motion-reduce:transition-none ${
                      isSelected
                        ? 'border-ac-primary-strong bg-ac-primary-strong text-ac-on-primary'
                        : 'border-ac-border-strong bg-ac-surface group-hover:border-ac-primary-strong'
                    }`}
                  >
                    {isSelected && <Check size={12} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0">
                    <span
                      className={`block text-sm font-medium ${
                        isSelected ? 'text-ac-text-strong' : 'text-ac-text'
                      }`}
                    >
                      {option.label}
                    </span>
                    {option.value === 'system' && isSelected && (
                      <span className="block text-xs text-ac-muted">
                        Currently {resolvedTheme}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Preferences toggles */}
      <div className="divide-y divide-ac-border py-2">
        <div className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0">
            <h4 id={tintedTitleId} className="text-sm font-semibold text-ac-text-strong sm:text-base">
              Tinted surfaces
            </h4>
            <p id={tintedDescId} className="mt-0.5 text-sm text-ac-muted">
              Softly wash backgrounds and cards with your accent shade
            </p>
          </div>
          <ToggleSwitch
            checked={activePreferences.tintedSurfaces}
            onChange={handleToggleTintedSurfaces}
            labelledBy={tintedTitleId}
            describedBy={tintedDescId}
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0">
            <h4 id={motionTitleId} className="text-sm font-semibold text-ac-text-strong sm:text-base">
              Reduce motion
            </h4>
            <p id={motionDescId} className="mt-0.5 text-sm text-ac-muted">
              Minimize transitions and UI animations
            </p>
          </div>
          <ToggleSwitch
            checked={activePreferences.reduceMotion}
            onChange={handleToggleReduceMotion}
            labelledBy={motionTitleId}
            describedBy={motionDescId}
          />
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ac-border pt-5">
        <button
          type="button"
          onClick={handleReset}
          disabled={isAtDefault}
          className="cursor-pointer inline-flex min-h-10 items-center gap-2 rounded-xl border border-ac-border-strong bg-ac-surface px-4 text-sm font-medium text-ac-text transition-colors hover:bg-ac-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong disabled:cursor-not-allowed disabled:border-ac-border disabled:text-ac-muted motion-reduce:transition-none"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Reset to default
        </button>

        {isDirty && (
          <button
            type="button"
            onClick={handleCancel}
            className="cursor-pointer inline-flex min-h-10 items-center rounded-xl border border-ac-border-strong bg-ac-surface px-4 text-sm font-medium text-ac-text transition-colors hover:bg-ac-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong motion-reduce:transition-none"
          >
            Cancel
          </button>
        )}
      </div>
      </form>
    </section>
  )
}
