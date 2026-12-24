import { Link } from 'react-router'
import heroImage from '../../../assets/landing/hero.jpg'
import { useAuth } from '../../auth/hooks/useAuth'

export default function HeroSection() {
  const { status } = useAuth()
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="landing-hero relative isolate overflow-hidden rounded-[28px]"
    >
      <div className="hero-rings" aria-hidden="true" />
      <div className="hero-side hero-side-left" aria-hidden="true" />
      <div className="hero-side hero-side-right" aria-hidden="true" />
      <div className="dot-pattern hero-dots" aria-hidden="true" />
      <div className="relative z-10 flex flex-col items-center px-6 pb-10 pt-28 text-center md:pt-28">
        <span className="landing-badge">Made for your campus</span>
        <h1
          id="hero-title"
          className="mt-2 text-[clamp(2rem,3.4vw,3rem)] leading-[1.2] tracking-[-0.045em] text-ac-text-strong"
        >
          Meet new people in your campus
        </h1>
        <p className="mt-2 max-w-[590px] text-base leading-[1.4] text-ac-muted md:text-[clamp(1rem,1.75vw,1.25rem)]">
          Find something better than scrolling. Discover campus events, join the conversation, and
          meet your people.
        </p>
        <img
          src={heroImage}
          alt="University students enjoying time together"
          className="hero-photo mt-8 w-full max-w-[800px] rounded-[26px] border-[3px] border-ac-surface-elevated object-cover shadow-lg sm:w-[64%]"
        />
        <Link
          to={status === 'authenticated' ? '/explore' : '/register'}
          className="-mt-0.5 rounded-b-[34px] bg-ac-surface-elevated/60 p-2 pt-3"
        >
          <span className="block rounded-full bg-ac-primary-strong px-8 py-3.5 text-base font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover">
            {/* Get started now */}
            {status === 'authenticated' ? 'Explore events' : 'Get started now'}
          </span>
        </Link>
      </div>
    </section>
  )
}
