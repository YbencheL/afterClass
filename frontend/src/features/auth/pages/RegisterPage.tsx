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
    <main className="mx-auto mt-40 w-fit box-border bg-gray-300 flex rounded-4xl justify-center relative 
                     before:absolute before:w-[95%] before:h-1 before:bg-gray-300 before:-top-3 before:rounded
                     after:absolute after:w-[95%] after:h-1 after:bg-gray-300 after:-bottom-3 after:rounded">
      <div className="img w-2xl h-2xs bg-gray-500 m-2 rounded-3xl"></div>
      <div className="content p-12">
        <h1 className="text-3xl mb-1">Create your account</h1>
        <p className="mb-4 text-center text-[15px] text-ac-muted">Please fill the following fields</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="">

            <p className="text-sm pb-0.5 ml-1">Username</p>
            <input
              type="text"
              name="username"
              placeholder="Enter your username"
              autoComplete="username"
              required
              className="w-full rounded-xl border p-2 pl-3 text-sm"
            />
          </div>

          <div className="">

            <p className="text-sm pb-0.5 ml-1">Display name</p>
            <input
              type="text"
              name="display_name"
              placeholder="Enter your display name"
              autoComplete="nickname"
              required
              className="w-full rounded-xl border p-2 pl-3 text-sm"
            />
          </div>
          <div className="">

            <p className="text-sm pb-0.5 ml-1">Email</p>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-xl border p-2 pl-3 text-sm"
            />
          </div>
          <div className="">

            <p className="text-sm pb-0.5 ml-1">Password</p>
            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              autoComplete="new-password"
              required
              className="w-full rounded-xl border p-2 pl-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className= "mt-6 rounded-xl bg-purple-500 p-2 text-white disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <a
          href={`${import.meta.env.VITE_API_BASE_URL}/auth/google`}
          className="mt-4 block rounded-xl border border-purple-300 px-4 py-2.5 text-center font-medium text-purple-700 hover:bg-purple-50"
        >
          Continue with Google
        </a>

        {error && (
          <p role="alert" className="mt-4 text-red-600">
            {error}
          </p>
        )}

        <Link to="/login" className="mt-4 block text-purple-600 text-sm text-center underline">
          Already have an account? Login
        </Link>
      </div>
    </main>
  )
}

