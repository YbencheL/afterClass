import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import { getCurrentUser, logoutUser } from '../../auth/api/auth.api'
import {
  getTwoFactorSetup,
  confirmTwoFactorSetup,
  disableTwoFactor,
} from '../../auth/api/twoFactorSettings.api'
import type { FormEvent } from 'react'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [qrCode, setQrCode] = useState('')
  const [twoFactorLoading, setTwoFactorLoading] = useState(false)
  const [verificationCode, setVerificationCode] = useState('')
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [disableCode, setDisableCode] = useState('')
  const [disableLoading, setDisableLoading] = useState(false)

  async function handleEnableTwoFactor() {
    setTwoFactorLoading(true)
    setError('')

    try {
      const qr = await getTwoFactorSetup()
      setQrCode(qr)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable 2FA')
    } finally {
      setTwoFactorLoading(false)
    }
  }

  async function handleConfirmTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!/^\d{6}$/.test(verificationCode)) return

    setConfirmLoading(true)
    setError('')

    try {
      await confirmTwoFactorSetup(verificationCode)

      const updatedUser = await getCurrentUser()

      if (!updatedUser) {
        throw new Error('Unable to refresh your profile')
      }

      setUser(updatedUser)
      setQrCode('')
      setVerificationCode('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm 2FA')
    } finally {
      setConfirmLoading(false)
    }
  }

  async function handleDisableTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!/^\d{6}$/.test(disableCode)) return

    setDisableLoading(true)
    setError('')

    try {
      await disableTwoFactor(disableCode)

      const updatedUser = await getCurrentUser()

      if (!updatedUser) {
        throw new Error('Unable to refresh your profile')
      }

      setUser(updatedUser)
      setDisableCode('')
      setQrCode('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable 2FA')
    } finally {
      setDisableLoading(false)
    }
  }

  async function handleLogout() {
    setLoading(true)
    setError('')

    try {
      await logoutUser()
      setUser(null)
      navigate('/', { replace: true })
    } catch {
      setError('Logout failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto mt-20 max-w-md p-6">
      <h1 className="mb-6 text-2xl font-bold">My Profile</h1>

      {user && (
        <div className="mb-6 space-y-2">
          <p>
            <strong>Display name:</strong> {user.display_name}
          </p>
          <p>
            <strong>Username:</strong> {user.username}
          </p>
          <p>
            <strong>Email:</strong> {user.email}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-4 text-red-600">
          {error}
        </p>
      )}

      {user && (
        <section className="mb-6 rounded-xl border border-purple-200 bg-purple-50 p-5">
          <h2 className="mb-2 text-lg font-semibold">Two-Factor Authentication</h2>

          {user.two_fa_enabled ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-green-700">
                ✓ Two-factor authentication is enabled.
              </p>

              <p className="text-sm text-gray-600">
                Enter the 6-digit code from your authenticator app to disable two-factor
                authentication.
              </p>

              <form onSubmit={handleDisableTwoFactor} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={disableCode}
                  onChange={(event) =>
                    setDisableCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  aria-label="2FA disable confirmation code"
                  required
                  className="block w-full rounded-lg border border-gray-300 bg-white p-3 text-center text-lg tracking-widest"
                />

                <button
                  type="submit"
                  disabled={disableLoading || disableCode.length !== 6}
                  className="rounded-lg bg-red-600 px-5 py-2.5 font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {disableLoading ? 'Disabling...' : 'Disable 2FA'}
                </button>
              </form>
            </div>
          ) : !qrCode ? (
            <>
              <p className="mb-4 text-sm text-gray-600">
                Add an extra layer of security to your account using an authenticator app.
              </p>

              <button
                type="button"
                onClick={handleEnableTwoFactor}
                disabled={twoFactorLoading}
                className="rounded-lg bg-purple-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {twoFactorLoading ? 'Loading...' : 'Enable 2FA'}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                1. Scan this QR code with Google Authenticator.
              </p>

              <img
                src={qrCode}
                alt="2FA setup QR code"
                width={200}
                height={200}
                className="rounded-lg border border-gray-200 bg-white p-3"
              />

              <p className="text-sm text-gray-600">
                2. Enter the 6-digit code from your authenticator app.
              </p>

              <form onSubmit={handleConfirmTwoFactor} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(event) =>
                    setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  placeholder="000000"
                  aria-label="2FA confirmation code"
                  required
                  className="block w-full rounded-lg border border-gray-300 bg-white p-3 text-center text-lg tracking-widest"
                />

                <button
                  type="submit"
                  disabled={confirmLoading || verificationCode.length !== 6}
                  className="rounded-lg bg-purple-600 px-5 py-2.5 font-medium text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {confirmLoading ? 'Verifying...' : 'Confirm 2FA'}
                </button>
              </form>

              <p className="text-sm text-amber-700">
                2FA will only be enabled after successful confirmation.
              </p>
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="rounded bg-red-500 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? 'Logging out...' : 'Logout'}
      </button>
    </main>
  )
}
