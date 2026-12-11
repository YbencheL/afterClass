import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { registerUser, getCurrentUser } from '../api/auth.api'
import { useAuth } from '../hooks/useAuth'

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { setUser } = useAuth()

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

  return (
    <main className="mx-auto mt-20  w-4xl p-6 bg-red-200 flex rounded-2xl justify-between">
      <div className="img w-100 h-100 bg-red-500 "></div>
      <div className="content ">

        <h1 className="mb-6 text-2xl font-bold">Create your account</h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            autoComplete="username"
            required
            className="rounded border p-2"
          />

          <input
            type="text"
            name="display_name"
            placeholder="Display name"
            autoComplete="nickname"
            required
            className="rounded border p-2"
          />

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
            autoComplete="new-password"
            required
            className="rounded border p-2"
          />

          <button
            type="submit"
            disabled={loading}
            className="rounded bg-purple-500 p-2 text-white disabled:opacity-50"
          >
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <a
          href={`${import.meta.env.VITE_API_BASE_URL}/auth/google`}
          className="mt-4 block rounded-lg border border-purple-300 px-4 py-2.5 text-center font-medium text-purple-700 hover:bg-purple-50"
        >
          Continue with Google
        </a>

        {error && (
          <p role="alert" className="mt-4 text-red-600">
            {error}
          </p>
        )}

        <Link to="/login" className="mt-4 block text-purple-600">
          Already have an account? Login
        </Link>
      </div>
    </main>
  )
}

