import { use, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'

export default function LandingNavbar() {
  const [isOpen, setIsOpen] = useState(false)
  const { user, status } = useAuth()
  return (
    <header className="landing-nav relative z-20">
      <nav
        aria-label="Main navigation"
        className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-[32px] bg-white/85 px-5 py-2 md:px-7"
      >
        <a href="#home" className="brand brand-font text-lg" aria-label="After Class home">
          afterClass
        </a>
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
            <a
              href="#home"
              aria-current="page"
              className="rounded-full bg-[#e3dcf7] px-6 py-1.5 text-center text-sm"
              onClick={() => setIsOpen(false)}
            >
              Home
            </a>
            <a
              href="#features"
              className="rounded-full px-5 py-1.5 text-center text-sm hover:bg-violet-100"
              onClick={() => setIsOpen(false)}
            >
              Features
            </a>
            <a
              href="#contact"
              className="rounded-full px-5 py-1.5 text-center text-sm hover:bg-violet-100"
              onClick={() => setIsOpen(false)}
            >
              Contact
            </a>
          </div>
          <div className="flex justify-center gap-6 text-sm">
            {status === 'loading' ? null : status === 'authenticated' && user ? (
              <span>{user.display_name}</span>
            ) : (
              <>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="text-[#29282b] hover:text-[#9586e3]"
                >
                  Register
                </Link>

                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="text-[#29282b] hover:text-[#9586e3]"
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
