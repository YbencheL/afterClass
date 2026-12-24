import { Link, Outlet } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function AdminRoute() {
  const { user } = useAuth()

  if (user?.role !== 'admin') {
    return (
      <div className="flex min-h-[90dvh] flex-col items-center justify-center gap-4 px-4 text-center">
        <ShieldAlert size={56} className="text-ac-danger" />

        <h1 className="text-3xl text-ac-text-strong">Access denied</h1>

        <p className="text-ac-muted">You do not have permission to access this page.</p>

        <Link
          to="/explore"
          replace
          className="rounded-xl bg-ac-secondary px-6 py-3 text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
        >
          Back to Explore
        </Link>
      </div>
    )
  }

  return <Outlet />
}
