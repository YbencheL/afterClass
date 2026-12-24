import type { FormEvent } from 'react'
import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, UserRound } from 'lucide-react'
import { Link, useNavigate, useLocation } from 'react-router'
import { loginAsGuest, loginUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import loginImage from '../../../assets/landing/createEvent.jpg'
import googleIcon from '../../../assets/landing/googleIcon.svg'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import Alert from '../../../shared/ui/Alert'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import BackendStatusNotice from '../components/BackendStatusNotice'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { status, setUser } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const googleLoginFailed = new URLSearchParams(location.search).get('error') === 'oauth_failed'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const data = {
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
    }

    setLoading(true)
    setError('')

    try {
      const user = await loginUser(data)

      const requestedPage = location.state?.from

      const redirectTo =
        typeof requestedPage === 'string' &&
        requestedPage.startsWith('/') &&
        !requestedPage.startsWith('//') &&
        !requestedPage.includes('\\')
          ? requestedPage
          : '/explore'

      if ('pendingToken' in user) {
        navigate('/2fa', {
          replace: true,
          state: {
            pendingToken: user.pendingToken,
            from: redirectTo,
          },
        })
        return
      }

      setUser(user)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  async function handleGuestLogin() {
    if (loading || guestLoading) return

    setGuestLoading(true)
    setError('')

    try {
      const guestUser = await loginAsGuest()
      setUser(guestUser)
      navigate('/explore', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue as guest')
    } finally {
      setGuestLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full flex-col p-2">
      <div className="relative isolate flex flex-1 items-center overflow-hidden rounded-4xl border border-ac-border bg-ac-background bg-[radial-gradient(ellipse_at_10%_15%,color-mix(in_srgb,var(--color-ac-primary)_20%,transparent),transparent_50%),radial-gradient(ellipse_at_90%_85%,var(--color-ac-secondary),transparent_55%)] px-3 pt-24 pb-8 sm:px-6">
        <div className="hero-rings" aria-hidden="true" />
        <main
          className="relative mx-auto flex w-full max-w-[1020px] flex-col items-stretch rounded-3xl border border-ac-border bg-ac-surface-elevated p-3.5 shadow-xl sm:p-5 md:h-[660px] md:flex-row md:gap-6
          before:pointer-events-none before:absolute before:-top-3 before:left-1/2 before:h-1 before:w-[95%] before:-translate-x-1/2 before:rounded before:bg-ac-surface-elevated/90
          after:pointer-events-none after:hidden after:absolute after:-bottom-3 after:left-1/2 after:h-1 after:w-[95%] after:-translate-x-1/2 after:rounded after:bg-ac-surface-elevated/90 md:after:block"
        >
          <div className="w-full shrink-0 md:h-full md:w-[54%]">
            <img
              src={loginImage}
              alt="Students hanging out outdoors on campus"
              className="h-56 w-full rounded-2xl object-cover sm:h-72 md:h-full"
            />
          </div>

          <div className="custom-scrollbar flex w-full flex-col items-center justify-center px-2 py-6 sm:px-6 md:h-full md:w-[46%] md:overflow-y-auto">
            <div className="w-full max-w-[340px]">
              <h1 className="mb-1 text-center text-3xl tracking-tight text-ac-text-strong">
                Welcome back!
              </h1>
              <p className="mb-6 text-center text-sm text-ac-muted">
                Please enter your email and password
              </p>

              <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3.5">
                <div>
                  <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-ac-text">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    required
                    className="w-full rounded-xl border border-ac-border bg-ac-input px-3.5 py-2.5 text-sm text-ac-text placeholder:text-ac-muted/80 transition-colors focus:border-ac-primary-strong focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1 block text-xs font-medium text-ac-text"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      maxLength={128}
                      required
                      className="w-full rounded-xl border border-ac-border bg-ac-input px-3.5 py-2.5 pr-11 text-sm text-ac-text placeholder:text-ac-muted/80 transition-colors focus:border-ac-primary-strong focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-ac-muted transition-colors hover:text-ac-text-strong"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || guestLoading}
                  className="mt-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-ac-primary-strong py-2.5 text-sm font-medium text-ac-on-primary shadow-sm transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <LoadingSpinner size={18} />}
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>

              <a
                href={`${API_BASE_URL}/auth/google`}
                className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-xl border border-ac-border bg-ac-input px-4 py-2.5 text-center text-sm font-medium text-ac-text transition-colors hover:bg-ac-hover"
              >
                <img src={googleIcon} alt="" className="h-5 w-5" />
                Login with Google
              </a>

              <button
                type="button"
                onClick={() => void handleGuestLogin()}
                disabled={loading || guestLoading}
                className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-ac-border-strong bg-ac-surface px-4 py-2.5 text-sm font-medium text-ac-primary-strong transition-colors hover:bg-ac-secondary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {guestLoading ? <LoadingSpinner size={16} /> : <UserRound size={16} aria-hidden="true" />}
                {guestLoading ? 'Entering as guest...' : 'Continue as Guest'}
              </button>

              {(error || googleLoginFailed) && (
                <Alert variant="error" className="mt-4 w-full">
                  {error ||
                    'Google authentication failed. Please try again or use email and password.'}
                </Alert>
              )}

              <BackendStatusNotice status={status} hasError={Boolean(error || googleLoginFailed)} />

              <Link
                to="/register"
                className="group mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-ac-border bg-ac-secondary/70 px-4 py-2.5 text-xs text-ac-muted transition-all hover:border-ac-border-strong hover:bg-ac-secondary"
              >
                <span>Don&apos;t have an account?</span>
                <span className="font-semibold text-ac-primary-strong transition-colors group-hover:text-ac-text-strong">
                  Register
                </span>
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="text-ac-primary-strong transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
