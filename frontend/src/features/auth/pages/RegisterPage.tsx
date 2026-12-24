import type { FormEvent } from 'react'
import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { getCurrentUser, loginAsGuest, registerUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import registerImage from '../../../assets/landing/createEvent.jpg'
import googleIcon from '../../../assets/landing/googleIcon.svg'
import { API_BASE_URL } from '../../../shared/api/apiConfig'
import Alert from '../../../shared/ui/Alert'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import BackendStatusNotice from '../components/BackendStatusNotice'

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()
  const { status, setUser } = useAuth()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const data = {
      username: String(formData.get('username') ?? ''),
      email: String(formData.get('email') ?? ''),
      password: String(formData.get('password') ?? ''),
      display_name: String(formData.get('display_name') ?? ''),
    }

    setLoading(true)
    setError('')

    let accountCreated = false

    try {
      await registerUser(data)
      accountCreated = true

      const user = await getCurrentUser()

      if (!user) {
        throw new Error('Could not verify authentication')
      }

      setUser(user)
      navigate('/explore', { replace: true })
    } catch (err) {
      if (accountCreated) {
        setError(
          'Account created, but authentication could not be confirmed. Please try logging in.',
        )
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed')
      }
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
          <div className="hidden w-full shrink-0 md:block md:h-full md:w-[54%]">
            <img
              src={registerImage}
              alt="Students hanging out outdoors on campus"
              className="h-full w-full rounded-2xl object-cover"
            />
          </div>
          <div className="custom-scrollbar flex w-full flex-col items-center justify-center px-2 py-4 sm:px-6 md:h-full md:w-[46%] md:overflow-y-auto">
            <div className="w-full max-w-[340px]">
              <h1 className="mb-1 text-center text-2xl tracking-tight text-ac-text-strong sm:text-3xl">
                Create your account
              </h1>
              <p className="mb-4 text-center text-sm text-ac-muted">
                Please fill the following fields
              </p>

              <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
                <div>
                  <label
                    htmlFor="register-username"
                    className="mb-1 block text-xs font-medium text-ac-text"
                  >
                    Username
                  </label>
                  <input
                    id="register-username"
                    type="text"
                    name="username"
                    placeholder="Enter your username"
                    autoComplete="username"
                    maxLength={30}
                    required
                    className="w-full rounded-xl border border-ac-border bg-ac-input px-3.5 py-2.5 text-sm text-ac-text placeholder:text-ac-muted/80 transition-colors focus:border-ac-primary-strong focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-display-name"
                    className="mb-1 block text-xs font-medium text-ac-text"
                  >
                    Display name
                  </label>
                  <input
                    id="register-display-name"
                    type="text"
                    name="display_name"
                    placeholder="Enter your display name"
                    autoComplete="nickname"
                    maxLength={100}
                    required
                    className="w-full rounded-xl border border-ac-border bg-ac-input px-3.5 py-2.5 text-sm text-ac-text placeholder:text-ac-muted/80 transition-colors focus:border-ac-primary-strong focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="mb-1 block text-xs font-medium text-ac-text"
                  >
                    Email
                  </label>
                  <input
                    id="register-email"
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
                    htmlFor="register-password"
                    className="mb-1 block text-xs font-medium text-ac-text"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="Enter your password"
                      autoComplete="new-password"
                      minLength={8}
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
                  {loading ? 'Registering...' : 'Register'}
                </button>
              </form>

              <a
                href={`${API_BASE_URL}/auth/google`}
                className="mt-3 flex items-center justify-center gap-2.5 rounded-xl border border-ac-border bg-ac-input px-4 py-2.5 text-center text-sm font-medium text-ac-text transition-colors hover:bg-ac-hover"
              >
                <img src={googleIcon} alt="" className="h-5 w-5" />
                Register with Google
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

              {error && (
                <Alert variant="error" className="mt-4 w-full">
                  {error}
                </Alert>
              )}

              <BackendStatusNotice status={status} hasError={Boolean(error)} />

              <Link
                to="/login"
                className="group mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-ac-border bg-ac-secondary/70 px-4 py-2.5 text-xs text-ac-muted transition-all hover:border-ac-border-strong hover:bg-ac-secondary"
              >
                <span>Already have an account?</span>
                <span className="font-semibold text-ac-primary-strong transition-colors group-hover:text-ac-text-strong">
                  Login
                </span>
                <ArrowRight
                  size={14}
                  aria-hidden="true"
                  className="text-ac-primary-strong transition-transform group-hover:translate-x-0.5"
                />
              </Link>
              <div className="links mt-3 flex justify-center gap-4 text-ac-muted">
                <Link
                  to="/privacy-policy"
                  className="text-xs underline transition-colors hover:text-ac-text"
                >
                  Privacy Policy
                </Link>
                <Link
                  to="/terms-of-service"
                  className="text-xs underline transition-colors hover:text-ac-text"
                >
                  Terms of Service
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

