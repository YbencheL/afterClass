import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export default function GuestOnlyRoute() {
  const { status } = useAuth()

  if (status === 'loading') {
    return <p className="p-6">Checking authentication...</p>
  }

  if (status === 'error') {
    return (
      <p role="alert" className="p-6">
        Unable to verify your session. Please refresh the page.
      </p>
    )
  }

  if (status === 'authenticated') {
    return <Navigate to="/explore" replace />
  }

  return <Outlet />
}
