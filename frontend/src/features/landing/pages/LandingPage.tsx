import HeroSection from '../components/HeroSection'
import FeaturesSection from '../components/FeaturesSection'
import ContactSection from '../components/ContactSection'
import NewsletterSection from '../components/NewsletterSection'
import LandingFooter from '../components/LandingFooter'
import { useEffect } from 'react'
import { useLocation } from 'react-router'
import '../landing.css'

export default function LandingPage() {
  const { hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const section = document.getElementById(hash.slice(1))
      section?.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [hash])

  return (
    <div className="landing-page mx-auto max-w-[1440px] p-2">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <main id="main-content">
        <HeroSection />
        <FeaturesSection />
        <ContactSection />
        <div className="landing-bottom relative isolate overflow-hidden">
          <div className="section-rings footer-rings" aria-hidden="true" />
          <div className="dot-pattern footer-dots" aria-hidden="true" />
          <NewsletterSection />
          <LandingFooter />
        </div>
      </main>
    </div>
  )
}
