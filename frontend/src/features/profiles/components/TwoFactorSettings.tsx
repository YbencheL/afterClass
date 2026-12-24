import { useState } from 'react'
import type { FormEvent } from 'react'
import { ToggleLeft } from 'lucide-react'
import { getCurrentUser } from '../../auth/api/auth.api'
import {
  confirmTwoFactorSetup,
  disableTwoFactor,
  getTwoFactorSetup,
} from '../../auth/api/twoFactorSettings.api'
import { useAuth } from '../../auth/hooks/useAuth'

export type ProfileAction =
  | 'setup'
  | 'confirm'
  | 'disable'
  | 'logout'
  | 'save'
  | 'avatar-upload'
  | 'avatar-delete'
  | 'export-data'
  | 'delete-account'
  | null

type TwoFactorSettingsProps = {
  pending: ProfileAction
  setPending: (action: ProfileAction) => void
}

const actionClass =
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-ac-secondary px-6 text-ac-text-strong transition-colors hover:bg-ac-secondary-hover focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong disabled:cursor-not-allowed disabled:opacity-60'

function CodeField({
  value = '',
  onChange,
  disabled,
  label,
}: {
  value?: string
  onChange?: (value: string) => void
  disabled: boolean
  label: string
}) {
  return (
    <label className="block">
      <span className="mb-4 block text-ac-text">{label}</span>
      <span className="relative block rounded-xl focus-within:outline focus-within:outline-offset-2 focus-within:outline-ac-primary-strong">
        <span aria-hidden="true" className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <span
              key={index}
              className="grid h-[49px] min-w-0 place-items-center rounded-[10px] border border-ac-border-strong bg-ac-input text-ac-text-strong tabular-nums"
            >
              {value[index]}
            </span>
          ))}
        </span>
        {onChange && (
          <input
            type="text"
            inputMode="numeric"
            name="two-factor-code"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            value={value}
            onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
            disabled={disabled}
            required
            className="absolute inset-0 size-full rounded-xl opacity-0 forced-colors:bg-[Canvas] forced-colors:px-3 forced-colors:text-[CanvasText] forced-colors:opacity-100"
          />
        )}
      </span>
    </label>
  )
}

function SetupPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto my-8 aspect-square w-full max-w-[300px] overflow-hidden rounded-xl bg-[#aaa] opacity-70 blur-[9px]"
    >
      <div className="relative size-full bg-[repeating-conic-gradient(#777_0%_25%,#ccc_0%_50%)] bg-[length:26%_22%]">
        <div className="absolute top-[8%] left-[8%] size-[25%] border-[12px] border-[#555] bg-[#bcbcbc]" />
        <div className="absolute top-[8%] right-[8%] size-[25%] border-[12px] border-[#555] bg-[#bcbcbc]" />
        <div className="absolute bottom-[8%] left-[8%] size-[25%] border-[12px] border-[#555] bg-[#bcbcbc]" />
        <div className="absolute top-[35%] right-[27%] h-[54%] w-[15%] rotate-45 bg-[#555]" />
      </div>
    </div>
  )
}

export default function TwoFactorSettings({ pending, setPending }: TwoFactorSettingsProps) {
  const { user, setUser } = useAuth()
  const [error, setError] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [code, setCode] = useState('')
  const enabled = !!user?.two_fa_enabled

  async function handleEnable() {
    if (pending) return
    setPending('setup')
    setError('')

    try {
      setQrCode(await getTwoFactorSetup())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable 2FA')
    } finally {
      setPending(null)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !/^\d{6}$/.test(code)) return

    setPending(enabled ? 'disable' : 'confirm')
    setError('')

    try {
      await (enabled ? disableTwoFactor(code) : confirmTwoFactorSetup(code))

      const updatedUser = await getCurrentUser()
      if (!updatedUser) throw new Error('Unable to refresh your profile')

      setUser(updatedUser)
      setQrCode('')
      setCode('')
    } catch (err) {
      const fallback = enabled ? 'Failed to disable 2FA' : 'Failed to confirm 2FA'
      setError(err instanceof Error ? err.message : fallback)
    } finally {
      setPending(null)
    }
  }

  return (
    <section
      aria-labelledby="profile-2fa-title"
      className="min-w-0 border-t border-ac-border pt-6 text-base lg:border-t-0 lg:border-l lg:pt-2 lg:pl-6 xl:pl-[30px] xl:text-xl"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3
          id="profile-2fa-title"
          className="text-xl text-ac-text-strong underline underline-offset-2 xl:text-2xl"
        >
          2FA setup
        </h3>
        <span
          role="status"
          className="rounded-full border border-current px-3.5 py-0.5 text-sm leading-tight text-ac-muted"
        >
          {enabled ? 'Enabled' : 'Disabled'}
        </span>
      </div>
      <p className="mt-2 text-ac-muted">Add one more layer of security</p>

      {!enabled && !qrCode && (
        <button
          type="button"
          onClick={handleEnable}
          disabled={!!pending}
          className={`mt-7 ${actionClass}`}
        >
          <ToggleLeft size={23} strokeWidth={1.5} aria-hidden="true" />
          {pending === 'setup' ? 'Loading...' : 'Enable'}
        </button>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-ac-danger">
          {error}
        </p>
      )}

      <div className="mt-4 rounded-xl border border-ac-border bg-ac-surface p-4 xl:p-5">
        {enabled || qrCode ? (
          <>
            <p className="text-ac-text">
              {enabled
                ? 'Enter the 6-digit code from your authenticator app to disable two-factor authentication.'
                : 'Scan this QR code with your authenticator app.'}
            </p>

            {!enabled && (
              <img
                src={qrCode}
                alt="2FA setup QR code"
                width={300}
                height={300}
                className="mx-auto mt-5 aspect-square w-full max-w-[300px] rounded-xl bg-white object-contain p-3"
              />
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <CodeField
                label={enabled ? 'Enter your 6-digit code' : 'Paste the code here'}
                value={code}
                onChange={setCode}
                disabled={!!pending}
              />
              <button
                type="submit"
                disabled={!!pending || code.length !== 6}
                className={actionClass}
              >
                {enabled
                  ? pending === 'disable'
                    ? 'Disabling...'
                    : 'Disable 2FA'
                  : pending === 'confirm'
                    ? 'Verifying...'
                    : 'Confirm 2FA'}
              </button>
              {!enabled && (
                <p className="text-sm text-ac-muted">
                  2FA will be enabled after you confirm the code.
                </p>
              )}
            </form>
          </>
        ) : (
          <>
            <p className="text-ac-text">Click enable and scan the QR code</p>
            <SetupPlaceholder />
            <CodeField disabled label="Paste the code here" />
          </>
        )}
      </div>
    </section>
  )
}
