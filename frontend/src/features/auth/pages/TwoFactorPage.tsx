import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { verifyTwoFactor } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import authImage from '../../../assets/landing/createEvent.jpg'
import Alert from '../../../shared/ui/Alert'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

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
    <div className="relative flex min-h-dvh w-full flex-col p-2">
      <div className="relative isolate flex flex-1 items-center overflow-hidden rounded-4xl border border-[#e0d9ee] bg-[radial-gradient(ellipse_at_10%_15%,#f7f2e7,transparent_50%),radial-gradient(ellipse_at_90%_85%,#dbd7fa,transparent_55%),linear-gradient(135deg,#f6f4fa,#ece9f9)] px-3 pt-24 pb-8 sm:px-6">
        <div className="hero-rings" aria-hidden="true" />
        <main
          className="relative mx-auto flex w-full max-w-[1020px] flex-col items-stretch rounded-3xl bg-[#FBFAFE] p-3.5 shadow-[0_18px_50px_rgba(88,65,137,0.10)] sm:p-5 md:h-[660px] md:flex-row md:gap-6
          before:pointer-events-none before:absolute before:-top-3 before:left-1/2 before:h-1 before:w-[95%] before:-translate-x-1/2 before:rounded before:bg-[#FBFAFE]/90
          after:pointer-events-none after:hidden after:absolute after:-bottom-3 after:left-1/2 after:h-1 after:w-[95%] after:-translate-x-1/2 after:rounded after:bg-[#FBFAFE]/90 md:after:block"
        >
          <div className="w-full shrink-0 md:h-full md:w-[54%]">
            <img
              src={authImage}
              alt="Students hanging out outdoors on campus"
              className="h-56 w-full rounded-2xl object-cover sm:h-72 md:h-full"
            />
          </div>

          <div className="custom-scrollbar flex w-full flex-col items-center justify-center px-2 py-8 sm:px-6 md:h-full md:w-[46%] md:overflow-y-auto">
            <div className="w-full max-w-[330px]">
              <h1 className="mb-2 text-center text-3xl leading-tight tracking-tight text-[#242329]">
                Two-factor auth
                <br />
                required
              </h1>

              <p className="mb-6 text-center text-sm text-ac-muted">
                Please enter the authentication code in the field below
              </p>

              <form onSubmit={handleSubmit} className="flex w-full flex-col gap-5">
                <label className="block">
                  <span className="sr-only">6-digit verification code</span>
                  <span className="relative block rounded-xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#908AE0]">
                    <span aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-2.5">
                      {Array.from({ length: 6 }, (_, index) => {
                        const isActive =
                          code.length === index || (code.length === 6 && index === 5)
                        return (
                          <span
                            key={index}
                            className={`grid h-12 min-w-0 place-items-center rounded-xl border text-lg font-medium text-[#242329] tabular-nums transition-colors ${
                              isActive
                                ? 'border-[#908AE0] bg-[#e7e1fa]'
                                : 'border-[#dbd3f4] bg-[#e5def8]'
                            }`}
                          >
                            {code[index] ?? ''}
                          </span>
                        )
                      })}
                    </span>
                    <input
                      id="two-factor-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={code}
                      onChange={(event) =>
                        setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      aria-label="Verification code"
                      required
                      className="absolute inset-0 size-full cursor-text rounded-xl opacity-0 forced-colors:opacity-100"
                    />
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading || code.length !== 6}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#908AE0] py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#7b74d6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <LoadingSpinner size={18} />}
                  {loading ? 'Verifying...' : 'Verify'}
                </button>
              </form>

              <p className="mt-3 text-center text-xs text-ac-muted">
                Open your auth app and get the code
              </p>

              {error && (
                <Alert variant="error" className="mt-4 w-full">
                  {error}
                </Alert>
              )}

              <Link
                to="/login"
                className="mt-5 block text-center text-xs font-medium text-[#584189] underline transition-colors hover:text-[#908AE0]"
              >
                Back to login
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
