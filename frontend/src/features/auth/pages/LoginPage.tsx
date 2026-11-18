import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router'
import { loginUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'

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
    <main className="mx-auto mt-20 max-w-md p-6">
      <h1 className="mb-6 text-2xl font-bold">Login</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <input
          type="email"
          name="email"
          placeholder="Email"
          autoComplete="email"
          required
          className="rounded border p-2"
        />

        <input
          type="password"
          name="password"
          placeholder="Password"
          autoComplete="current-password"
          required
          className="rounded border p-2"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-purple-500 p-2 text-white disabled:opacity-50"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>

      <a
        href={`${import.meta.env.VITE_API_BASE_URL}/auth/google`}
        className="mt-4 block rounded-lg border border-purple-300 px-4 py-2.5 text-center font-medium text-purple-700 hover:bg-purple-50"
      >
        Continue with Google
      </a>

      {(error || googleLoginFailed) && (
        <p role="alert" className="mt-4 text-red-600">
          {error || 'Google authentication failed. Please try again or use email and password.'}
        </p>
      )}

      <Link to="/register" className="mt-4 block text-purple-600">
        Don't have an account? Register
      </Link>
    </main>
  )
}
