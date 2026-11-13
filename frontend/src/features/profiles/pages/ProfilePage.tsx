import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import { logoutUser } from '../../auth/api/auth.api'

export default function ProfilePage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setLoading(true)
    setError('')

    try {
      await logoutUser()
      setUser(null)
      navigate('/', { replace: true })
    } catch {
      setError('Logout failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto mt-20 max-w-md p-6">
      <h1 className="mb-6 text-2xl font-bold">My Profile</h1>

      {user && (
        <div className="mb-6 space-y-2">
          <p>
            <strong>Display name:</strong> {user.display_name}
          </p>
          <p>
            <strong>Username:</strong> {user.username}
          </p>
          <p>
            <strong>Email:</strong> {user.email}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-4 text-red-600">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="rounded bg-red-500 px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? 'Logging out...' : 'Logout'}
      </button>
    </main>
  )
}
