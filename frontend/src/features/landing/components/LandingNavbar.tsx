import { useState } from 'react'
import { Menu, X, UsersRound, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import NotificationBell from '../../notifications/components/NotificationBell'
import MessagesButton from '../../chat/components/MessagesButton'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

type LandingNavbarProps = {
  onOpenProfile: () => void
}

export default function LandingNavbar({ onOpenProfile }: LandingNavbarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null)
  const { user, status } = useAuth()
  const { pathname, hash } = useLocation()
  const isAuthenticated = status === 'authenticated' && !!user
  const resolvedAvatarUrl = resolveImageUrl(user?.avatar_url)
  const showAvatar = Boolean(resolvedAvatarUrl && failedAvatarUrl !== resolvedAvatarUrl)

  const isHome = pathname === '/' && (!hash || hash === '#home')
  const isFeatures = pathname === '/' && hash === '#features'
  const isContact = pathname === '/' && hash === '#contact'

  const linkClass = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-center text-sm font-medium transition-all duration-200 ${
      active
        ? 'bg-linear-to-r from-[#e5ddf8] to-[#d7ccf5] text-[#371e6b] shadow-xs ring-1 ring-[#cbbced]/70'
        : 'text-[#464252] hover:bg-violet-50/90 hover:text-[#2a2538]'
    }`

  return (
    <header className="landing-nav relative z-20">
      <nav
        aria-label="Main navigation"
        className="flex min-h-12 flex-wrap items-center
        justify-between gap-2 rounded-[32px]
        border border-white/85 bg-white/88
        px-3 py-2 shadow-[0_10px_30px_rgba(68,36,119,0.09)] backdrop-blur-xl sm:gap-3 sm:px-5 xl:px-7"
      >
        <Link to="/" className="brand brand-font text-lg">
          afterClass
        </Link>
        <button
          type="button"
          className="order-3 grid size-10 shrink-0 place-items-center rounded-full hover:bg-violet-100 xl:hidden"
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={isOpen}
          aria-controls="landing-navigation"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div
          id="landing-navigation"
          className={`${isOpen ? 'flex' : 'hidden'} order-last w-full flex-col gap-4 pb-3 xl:contents`}
        >
          <div className="flex flex-col gap-2 xl:absolute xl:left-1/2 xl:-translate-x-1/2 xl:flex-row xl:gap-5">
            {isAuthenticated ? (
              <>
                <Link
                  to="/explore"
                  className={linkClass(pathname === '/explore')}
                  onClick={() => setIsOpen(false)}
                >
                  Explore
                </Link>
                <Link
                  to="/map"
                  className={linkClass(pathname === '/map')}
                  onClick={() => setIsOpen(false)}
                >
                  Campus map
                </Link>
                <Link
                  to="/my-events"
                  className={linkClass(pathname === '/my-events')}
                  onClick={() => setIsOpen(false)}
                >
                  My events
                </Link>
                <Link
                  to="/memories"
                  className={linkClass(pathname === '/memories')}
                  onClick={() => setIsOpen(false)}
                >
                  Memories
                </Link>
                <Link
                  to="/friends"
                  className={`${linkClass(pathname === '/friends')} xl:hidden`}
                  onClick={() => setIsOpen(false)}
                >
                  Friend zone
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className={`${linkClass(pathname === '/admin')} flex items-center justify-center gap-2`}
                    onClick={() => setIsOpen(false)}
                  >
                    <ShieldCheck size={18} />
                    Admin
                  </Link>
                )}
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

          {/* Register and Login - guests only */}
          {!isAuthenticated && (
            <div className="flex items-center justify-center gap-1 text-sm">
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
            </div>
          )}
        </div>

        {/* Authenticated user controls */}
        {isAuthenticated && user && (
          <div
            className="order-2 ml-auto flex shrink-0
            items-center gap-2 sm:gap-3"
          >
            {/* Friend zone - desktop only */}
            <Link
              to="/friends"
              className={`hidden items-center gap-2 rounded-full border-4 px-2 py-1 transition-colors xl:flex ${
                pathname === '/friends'
                  ? 'border-[#cfc2f0] bg-[#ece6fa]'
                  : 'border-[#e9e3f8] bg-white hover:bg-[#f5f2fc]'
              }`}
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

            {user.oauth_provider === 'guest' && (
              <span className="hidden rounded-full border border-[#dfd8f0] bg-[#f4f1fc] px-2.5 py-1 text-xs font-medium text-[#584189] sm:inline-block">
                Guest
              </span>
            )}

            {/* Profile button */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Open my profile"
              aria-haspopup="dialog"
              className="cursor-pointer grid size-11 shrink-0
                place-items-center overflow-hidden rounded-full
                border-4 border-[#e9e3f8] bg-[#dcd4f0] transition-colors hover:border-[#cfc2f0]"
            >
              {showAvatar ? (
                <img
                  src={resolvedAvatarUrl}
                  alt=""
                  onError={() => setFailedAvatarUrl(resolvedAvatarUrl ?? null)}
                  className="size-full object-cover"
                />
              ) : (
                <span className="text-lg font-medium text-[#59555f]">
                  {user.display_name?.charAt(0).toUpperCase() || 'U'}
                </span>
              )}
            </button>

            {/* Messages (compact circular button matching notifications) */}
            <MessagesButton key={`dm-${user.id}`} />

            {/* Notifications */}
            <NotificationBell key={user.id} />
          </div>
        )}
      </nav>
    </header>
  )
}
