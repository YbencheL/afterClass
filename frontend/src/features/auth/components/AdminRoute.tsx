import { Link, Outlet } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function AdminRoute() {
  const { user } = useAuth()

  if (user?.role !== 'admin') {
    return (
      <div className="flex min-h-[90dvh] flex-col items-center justify-center gap-4 px-4 text-center">
        <ShieldAlert size={56} className="text-[#A94C55]" />

        <h1 className="text-3xl text-[#222222]">Access denied</h1>

        <p className="text-[#777777]">You do not have permission to access this page.</p>

        <Link
          to="/explore"
          replace
          className="rounded-xl bg-[#D8CFEE] px-6 py-3 text-[#504a59] hover:bg-[#C9BDE5]"
        >
          Back to Explore
        </Link>
      </div>
    )
  }

  return <Outlet />
}
