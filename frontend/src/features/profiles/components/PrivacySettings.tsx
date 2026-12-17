import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { exportPersonalData, deleteAccount } from '../api/gdpr.api'
import type { ProfileAction } from './TwoFactorSettings'
import type { LoginResponse } from '../../auth/types/auth.types'

type PrivacySettingsProps = {
  user: LoginResponse
  pending: ProfileAction
  setPending: (value: ProfileAction) => void
  onAccountDeleted: () => void
}

export default function PrivacySettings({
  user,
  pending,
  setPending,
  onAccountDeleted,
}: PrivacySettingsProps) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const requiresPassword =
    user.oauth_provider !== 'google' && user.oauth_provider !== 'guest'
  const requiresTwoFactor = user.two_fa_enabled

  async function handleExportData() {
    if (pending) return

    setPending('export-data')
    setError('')
    setSuccess('')

    try {
      const data = await exportPersonalData()

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })

      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = 'afterclass-my-data.json'
      document.body.appendChild(link)
      link.click()
      link.remove()

      setTimeout(() => URL.revokeObjectURL(url), 1000)

      setSuccess('Your personal data is ready to download.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export personal data.')
    } finally {
      setPending(null)
    }
  }

  function handleCancelDeletion() {
    if (pending) return

    setIsDeleteOpen(false)
    setEmail('')
    setPassword('')
    setCode('')
    setDeleteError('')
  }

  async function handleDeleteAccount() {
    if (pending || !isDeleteOpen) return

    setDeleteError('')

    if (email.trim().toLowerCase() !== user.email.toLowerCase()) {
      setDeleteError('Email does not match your account.')
      return
    }

    if (requiresPassword && (password.length < 8 || password.length > 128)) {
      setDeleteError('Please enter your valid password.')
      return
    }

    if (requiresTwoFactor && !/^\d{6}$/.test(code)) {
      setDeleteError('Enter a valid six-digit authentication code.')
      return
    }

    setPending('delete-account')

    try {
      await deleteAccount({
        email: email.trim(),
        ...(requiresPassword ? { password } : {}),
        ...(requiresTwoFactor ? { code } : {}),
      })

      setPassword('')
      setCode('')

      onAccountDeleted()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete account.')
    } finally {
      setPending(null)
    }
  }

  return (
    <section className="flex flex-col gap-4 border-t border-[#d0d0d0] pt-5">
      <h3 className="text-xl underline underline-offset-2 xl:text-[22px]">Privacy & Data</h3>

      <div className="flex flex-col gap-3">
        <h4 className="text-lg text-[#333333]">Export personal data</h4>

        <p className="text-sm text-[#606060]">
          Download a copy of your personal information, events, messages and other account data.
        </p>

        <button
          type="button"
          onClick={() => void handleExportData()}
          disabled={!!pending}
          className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-[#e0daf2] px-4 py-3 text-[#606060] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download size={20} />

          {pending === 'export-data' ? 'Exporting...' : 'Export data'}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="text-sm text-green-700">
          {success}
        </p>
      )}
      <div className="flex flex-col gap-3 border-t border-[#d0d0d0] pt-4">
        <h4 className="text-lg text-[#A94C55]">Delete account</h4>

        <p className="text-sm text-[#606060]">
          Permanently delete your account and anonymize your personal information.
        </p>

        {!isDeleteOpen ? (
          <button
            type="button"
            disabled={!!pending}
            onClick={() => setIsDeleteOpen(true)}
            className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-[#FBE5E7] px-4 py-3 text-[#A94C55] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={20} />
            Delete account
          </button>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void handleDeleteAccount()
            }}
            className="flex flex-col gap-3 rounded-xl border border-[#E8C4C8] bg-white p-4"
          >
            <h4 className="font-medium text-[#A94C55]">Confirm account deletion</h4>

            <p className="text-sm text-[#606060]">
              This action cannot be undone. Your existing messages and ratings will remain visible
              under "Deleted User".
            </p>

            <label className="flex flex-col gap-1 text-sm">
              Email address
              <input
                type="email"
                name="delete-account-email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Confirm your email"
                required
                disabled={!!pending}
                className="w-full rounded-xl border border-[#d0d0d0] px-3 py-2"
              />
            </label>

            {requiresPassword && (
              <label className="flex flex-col gap-1 text-sm">
                Password
                <input
                  type="password"
                  name="delete-account-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={!!pending}
                  className="w-full rounded-xl border border-[#d0d0d0] px-3 py-2"
                />
              </label>
            )}

            {requiresTwoFactor && (
              <label className="flex flex-col gap-1 text-sm">
                Authentication code
                <input
                  type="text"
                  name="delete-account-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit code"
                  required
                  maxLength={6}
                  disabled={!!pending}
                  className="w-full rounded-xl border border-[#d0d0d0] px-3 py-2"
                />
              </label>
            )}

            {deleteError && (
              <p role="alert" className="text-sm text-red-700">
                {deleteError}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCancelDeletion}
                disabled={!!pending}
                className="cursor-pointer rounded-xl bg-[#e7e7e7] px-4 py-2 text-[#606060] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={!!pending}
                className="cursor-pointer rounded-xl bg-[#A94C55] px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending === 'delete-account' ? 'Deleting...' : 'Delete permanently'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
