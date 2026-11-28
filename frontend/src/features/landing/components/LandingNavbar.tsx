import { useState } from 'react'
import { Menu, X, Bell, UsersRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'

type LandingNavbarProps = {
  onOpenProfile: () => void
}

export default function LandingNavbar({ onOpenProfile }: LandingNavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { user, status } = useAuth()
  const { pathname, hash } = useLocation()
  const isAuthenticated = status === 'authenticated' && !!user

  const isHome = pathname === '/' && (!hash || hash === '#home')
  const isFeatures = pathname === '/' && hash === '#features'
  const isContact = pathname === '/' && hash === '#contact'

  const linkClass = (active: boolean) =>
    `rounded-full px-5 py-1.5 text-center text-sm transition-colors ${
      active ? 'bg-[#e3dcf7]' : 'hover:bg-violet-100'
    }`

  return (
    <header className="landing-nav relative z-20">
      <nav
        aria-label="Main navigation"
        className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-[32px] border-2 border-[#E5E1ED] bg-white shadow-xl px-5 py-2 md:px-7"
      >
        <Link to="/" className="brand brand-font text-lg">
          afterClass
        </Link>
        <button
          type="button"
          className="grid size-10 place-items-center rounded-full hover:bg-violet-100 md:hidden"
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={isOpen}
          aria-controls="landing-navigation"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div
          id="landing-navigation"
          className={`${isOpen ? 'flex' : 'hidden'} w-full flex-col gap-4 pb-3 md:contents`}
        >
          <div className="flex flex-col gap-2 md:absolute md:left-1/2 md:-translate-x-1/2 md:flex-row md:gap-5">
            {status === 'loading' ? null : isAuthenticated ? (
              <>
                <Link
                  to="/explore"
                  className={linkClass(pathname === '/explore')}
                  onClick={() => setIsOpen(false)}
                >
                  Explore
                </Link>
                <Link
                  to="/my-events"
                  className={linkClass(pathname === '/my-events')}
                  onClick={() => setIsOpen(false)}
                >
                  My events
                </Link>
              </>
            ) : (
              <>
                <Link to="/" className={linkClass(isHome)} onClick={() => setIsOpen(false)}>
                  Home
                </Link>

                <Link
                  to="/#features"
                  className={linkClass(isFeatures)}
                  onClick={() => setIsOpen(false)}
                >
                  Features
                </Link>

                <Link
                  to="/#contact"
                  className={linkClass(isContact)}
                  onClick={() => setIsOpen(false)}
                >
                  Contact
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-1 text-sm">
            {status === 'loading' ? null : isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <Link
                  to={'/friends'}
                  className="hidden items-center gap-2 rounded-full border-4 border-[#e9e3f8] bg-white px-2 py-1 lg:flex"
                >
                  <div className="flex -space-x-2">
                    <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-[#d7c9f2]">
                      <UsersRound size={16} />
                    </span>
                    <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-[#b3c5f0]">
                      <UsersRound size={16} />
                    </span>
                  </div>

                  <span className="px-2 text-sm font-medium">Friend zone</span>
                </Link>

                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-label="Open my profile"
                  aria-haspopup="dialog"
                  className="cursor-pointer grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-[#e9e3f8] bg-[#dcd4f0]"
                >
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="text-lg font-medium text-[#59555f]">
                      {user.display_name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </button>

                {/* Notifications - visual placeholder */}
                <span
                  title="Notifications coming soon"
                  aria-label="Notifications coming soon"
                  className="cursor-pointer grid size-11 shrink-0 place-items-center rounded-full bg-[#e3dcf7] text-[#29282b]"
                >
                  <Bell size={21} />
                </span>
              </div>
            ) : (
              <>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className={linkClass(pathname === '/register')}
                >
                  Register
                </Link>

                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className={linkClass(pathname === '/login')}
                >
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}
