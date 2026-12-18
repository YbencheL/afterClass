import { Navigate, Outlet } from 'react-router'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { useAuth } from '../hooks/useAuth'

export default function GuestOnlyRoute() {
  const { status } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-3 px-6 pt-24 text-sm text-ac-muted">
        <LoadingSpinner size={18} />
        <span>Checking authentication...</span>
      </div>
    )
  }

  if (status === 'authenticated') {
    return <Navigate to="/explore" replace />
  }

  return <Outlet />
}
