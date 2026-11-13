import type { FormEvent } from 'react'
import { useState } from 'react'
import { Link } from 'react-router'
import { registerUser } from '../api/auth.api'

export default function RegisterPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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
    setSuccess('')

    try {
      const response = await registerUser(data)

      setSuccess(response.message)
      form.reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto mt-20 max-w-md p-6">
      <h1 className="mb-6 text-2xl font-bold">Register</h1>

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

      {error && (
        <p role="alert" className="mt-4 text-red-600">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="mt-4 text-green-600">
          {success}
        </p>
      )}

      <Link to="/login" className="mt-4 block text-purple-600">
        Already have an account? Login
      </Link>
    </main>
  )
}
