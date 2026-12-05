import { Link } from 'react-router'

export default function LandingFooter() {
  return (
    <footer className="relative z-10 grid gap-8 px-[6%] pb-12 pt-6 sm:grid-cols-3 md:pb-16">
      <div>
        <a href="#home" className="brand brand-font text-[30px] tracking-tight">
          afterClass
        </a>
        <p className="mt-3 max-w-52 text-sm leading-relaxed text-[#696470]">
          Your campus. Your people.
        </p>
      </div>
      <nav
        aria-label="Footer navigation"
        className="flex flex-col items-start gap-3 pt-3 text-base text-[#615d67]"
      >
        <a href="#features" className="hover:text-[#7967bf]">
          Platform features
        </a>
        <Link to="/explore" className="">
          Explore activities
        </Link>
      </nav>
      <div className="flex flex-col items-start gap-3 pt-3 text-base text-[#615d67]">
        <a href="#contact" className="hover:text-[#7967bf]">
          Contact us
        </a>
        <span>
          <Link to="/privacy-policy" className="hover:text-[#7967bf] underline underline-offset-2">
            Privacy policy
          </Link>
          {' & '}
          <Link
            to="/terms-of-service"
            className="hover:text-[#7967bf] underline underline-offset-2"
          >
            Terms of service
          </Link>
        </span>
      </div>
    </footer>
  )
}
