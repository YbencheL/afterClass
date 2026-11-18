import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { verifyTwoFactor } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'

export default function TwoFactorPage() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { setUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const state = location.state as {
    pendingToken?: string
    from?: string
  } | null

  const urlToken = new URLSearchParams(location.search).get('pendingToken')

  const pendingToken = state?.pendingToken ?? urlToken

  const requestedPage = state?.from
  const redirectTo =
    typeof requestedPage === 'string' &&
    requestedPage.startsWith('/') &&
    !requestedPage.startsWith('//') &&
    !requestedPage.includes('\\')
      ? requestedPage
      : '/explore'

  if (!pendingToken) {
    return <Navigate to="/login" replace />
  }

  useEffect(() => {
    if (urlToken) {
      navigate('/2fa', {
        replace: true,
        state: {
          pendingToken: urlToken,
          from: state?.from ?? '/explore',
        },
      })
    }
  }, [urlToken, navigate, state?.from])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!pendingToken || code.length !== 6) return

    setLoading(true)
    setError('')

    try {
      const user = await verifyTwoFactor(pendingToken, code)

      setUser(user)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto mt-20 max-w-md p-6">
      <h1 className="mb-3 text-2xl font-bold">Two-factor verification</h1>

      <p className="mb-6 text-gray-600">Enter the 6-digit code from your authenticator app.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          aria-label="Verification code"
          required
          className="rounded border p-3 text-center text-xl tracking-widest"
        />

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="rounded bg-purple-500 p-3 text-white disabled:opacity-50"
        >
          {loading ? 'Verifying...' : 'Verify code'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}

      <Link to="/login" className="mt-5 block text-purple-600">
        Back to login
      </Link>
    </main>
  )
}
