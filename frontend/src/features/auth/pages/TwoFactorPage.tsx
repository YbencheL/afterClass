import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { verifyTwoFactor } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import authImage from '../../../assets/landing/createEvent.jpg'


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

  if (!pendingToken) {
    return <Navigate to="/login" replace />
  }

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
    <div className="p-2 relative overflow-hidden h-svh">
      <div className="relative h-full rounded-4xl border border-[#e0d9ee] bg-ac-background p-2 pt-22 md:pt-10 flex items-center ">
        <div className="hero-rings" aria-hidden="true" />
        <main className="w-full h-full md:h-162 max-w-6xl bg-[#FBFAFE] flex flex-col items-center justify-between rounded-3xl p-2 mx-auto
        md:flex md:flex-row md:justify-center md:gap-4 md:w-fit 
        relative before:absolute before:w-[95%] before:h-1 before:bg-[#FBFAFE] before:-top-3 before:rounded before:left-1/2 before:-translate-x-1/2
        after:hidden md:after:block after:absolute after:w-[95%] after:h-1 after:bg-[#FBFAFE] after:-bottom-3 after:rounded after:left-1/2 after:-translate-x-1/2">

          <div className="content w-full max-w-150 flex flex-col items-center p-6 md:px-12 md:w-1/2">

            <h1 className="text-3xl mb-1 tracking-tighter text-center">Two-factor verification</h1>

            <p className="mb-4 text-center text-[15px] text-ac-muted">Enter the 6-digit code from your authenticator app.</p>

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
                className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-xl text-center focus:border-gray-500 focus:outline-none"
              />

              <button
                type="submit"
                disabled={loading || code.length !== 6}
                className="rounded-xl bg-[#908AE0] p-3 text-white disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify code'}
              </button>
            </form>

            {error && (
              <p role="alert" className="mt-4 text-red-600">
                {error}
              </p>
            )}

            <Link to="/login" className="mt-5 block text-[#908AE0]">
              Back to login
            </Link>
          </div>
          <img src={authImage} alt="loginImage" className="img md:block md:order-first md:w-1/2 object-cover w-full h-full max-h-96 md:max-h-full max-w-150 rounded-2xl" />
        </main>
      </div>
    </div>
  )
}
