import { Outlet, useLocation } from 'react-router'
import LandingNavbar from '../../features/landing/components/LandingNavbar'

export default function MainLayout() {
  const { pathname } = useLocation()
  const isLandingPage = pathname === '/'

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 px-2 pt-2">
        <div className="mx-auto max-w-[1424px]">
          <LandingNavbar />
        </div>
      </div>

      <div className={isLandingPage ? '' : 'pt-24'}>
        <Outlet />
      </div>
    </>
  )
}
