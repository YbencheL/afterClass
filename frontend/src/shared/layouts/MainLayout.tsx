import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import LandingNavbar from '../../features/landing/components/LandingNavbar'
import ProfileModal from '../../features/profiles/components/ProfileModal'
import { useAuth } from '../../features/auth/hooks/useAuth'

export default function MainLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { status } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)

  const isLandingPage = pathname === '/'
  const isProfileLink = pathname.replace(/\/+$/, '').toLowerCase() === '/profile'

  function closeProfile() {
    setProfileOpen(false)
    if (isProfileLink) navigate('/explore', { replace: true })
  }

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 px-2 pt-2">
        <div className="mx-auto max-w-[1424px]">
          <LandingNavbar onOpenProfile={() => setProfileOpen(true)} />
        </div>
      </div>

      <div className={isLandingPage ? '' : 'pt-24'}>
        <Outlet />
      </div>

      {(profileOpen || isProfileLink) && status === 'authenticated' && (
        <ProfileModal onClose={closeProfile} />
      )}
    </>
  )
}
