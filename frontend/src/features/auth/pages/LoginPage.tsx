import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router'
import { loginUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'
import loginImage from '../../../assets/landing/createEvent.jpg'
import googleIcon from '../../../assets/landing/googleIcon.svg'

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setUser } = useAuth()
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

  return (
    <div className="p-2 relative overflow-hidden h-svh">
      <div className="relative h-full rounded-4xl border border-[#e0d9ee] bg-ac-background p-2 pt-22 md:pt-10 flex items-center ">
        <div className="hero-rings" aria-hidden="true" />
        <main className="w-full h-full md:h-162 max-w-6xl bg-[#FBFAFE] flex flex-col rounded-3xl justify-center items-center p-2 mx-auto
        md:flex md:flex-row md:justify-center md:gap-4 md:w-fit
        relative before:absolute before:w-[95%] before:h-1 before:bg-[#FBFAFE] before:-top-3 before:rounded before:left-1/2 before:-translate-x-1/2
        after:hidden md:after:block after:absolute after:w-[95%] after:h-1 after:bg-[#FBFAFE] after:-bottom-3 after:rounded after:left-1/2 after:-translate-x-1/2">
          <div className="content w-full max-w-150 flex flex-col items-center p-6 md:px-12 md:w-1/2">

            <h1 className="text-3xl mb-1 tracking-tighter text-center">Welcome back!</h1>
            <p className="mb-4 text-center text-[15px] text-ac-muted">Enter your email and password</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
              
              <div className="">

              <p className="pb-0.5 ml-1 text-gray-700">Email</p>
              <input
                type="email"
                name="email"
                placeholder="Enter email"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
                </div>
              
              <div className="">

              <p className="pb-0.5 ml-1 text-gray-700">Password</p>
              <input
                type="password"
                name="password"
                placeholder="Enter Password"
                autoComplete="current-password"
                required
                className="w-full rounded-xl border border-gray-300 p-2 pl-3 text-sm focus:border-gray-500 focus:outline-none"
                />
                </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-4 rounded-xl bg-[#908AE0] p-2 text-white disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Logging in...' : 'Login'}
              </button>
            </form>

            <a
              href={`${import.meta.env.VITE_API_BASE_URL}/auth/google`}
              className="w-full mt-4 rounded-xl border border-gray-300 px-4 py-2.5 text-center font-medium hover:bg-purple-50 flex justify-center gap-3"
            >
              <img src={googleIcon} alt="GoogleIcon" className="w-6 h-6" />
              Continue with Google
            </a>

            {(error || googleLoginFailed) && (
              <p role="alert" className="mt-4 text-red-600">
                {error || 'Google authentication failed. Please try again or use email and password.'}
              </p>
            )}

            <Link to="/register" className="mt-2 block text-['#908AE0'] text-sm text-center underline">
              Don't have an account? Register
            </Link>
          </div>
          <img src={loginImage} alt="loginImage" className="img md:block md:order-first md:w-1/2 object-cover w-full h-full max-h-72 md:max-h-full max-w-150 rounded-2xl" />
        </main>
      </div>
    </div>
  )
}
