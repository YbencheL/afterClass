import { Link } from 'react-router'

export default function LandingFooter() {
  return (
    <footer className="relative z-10 grid gap-8 px-[6%] pb-12 pt-6 sm:grid-cols-3 md:pb-16">
      <div>
        <a href="#home" className="brand brand-font text-[30px] tracking-tight text-ac-text-strong">
          afterClass
        </a>
        <p className="mt-3 max-w-52 text-sm leading-relaxed text-ac-muted">
          Your campus. Your people.
        </p>
      </div>
      <nav
        aria-label="Footer navigation"
        className="flex flex-col items-start gap-3 pt-3 text-base text-ac-muted"
      >
        <a href="#features" className="transition-colors hover:text-ac-primary-strong">
          Platform features
        </a>
        <Link to="/explore" className="transition-colors hover:text-ac-primary-strong">
          Explore activities
        </Link>
      </nav>
      <div className="flex flex-col items-start gap-3 pt-3 text-base text-ac-muted">
        <a href="#contact" className="transition-colors hover:text-ac-primary-strong">
          Contact us
        </a>
        <span>
          <Link
            to="/privacy-policy"
            className="underline underline-offset-2 transition-colors hover:text-ac-primary-strong"
          >
            Privacy policy
          </Link>
          {' & '}
          <Link
            to="/terms-of-service"
            className="underline underline-offset-2 transition-colors hover:text-ac-primary-strong"
          >
            Terms of service
          </Link>
        </span>
      </div>
    </footer>
  )
}
