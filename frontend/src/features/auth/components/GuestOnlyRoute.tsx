import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'

export default function GuestOnlyRoute() {
  const { status } = useAuth()

  if (status === 'authenticated') {
    return <Navigate to="/explore" replace />
  }

  return <Outlet />
}
