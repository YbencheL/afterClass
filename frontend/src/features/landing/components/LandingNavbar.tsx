import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'

export default function LandingNavbar() {
  const [isOpen, setIsOpen] = useState(false)
  const { user, status } = useAuth()
  const { pathname, hash } = useLocation()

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

            <Link to="/#contact" className={linkClass(isContact)} onClick={() => setIsOpen(false)}>
              Contact
            </Link>
          </div>

          <div className="flex items-center justify-center gap-1 text-sm">
            {status === 'loading' ? null : status === 'authenticated' && user ? (
              <Link to="/profile">{user.display_name}</Link>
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
