import { Navigate, Outlet, useLocation } from 'react-router'
import Alert from '../../../shared/ui/Alert'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { useAuth } from '../hooks/useAuth'

export default function ProtectedRoute() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-3 px-6 pt-24 text-sm text-ac-muted">
        <LoadingSpinner size={18} />
        <span>Checking authentication...</span>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 pt-24">
        <Alert variant="error" className="max-w-md">
          Unable to verify your session. Please check that the backend is running and refresh the
          page.
        </Alert>
      </div>
    )
  }

  if (status === 'guest') {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search + location.hash,
        }}
      />
    )
  }

  return <Outlet />
}
