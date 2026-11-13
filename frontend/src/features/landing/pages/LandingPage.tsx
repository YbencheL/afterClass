import HeroSection from '../components/HeroSection'
import FeaturesSection from '../components/FeaturesSection'
import ContactSection from '../components/ContactSection'
import NewsletterSection from '../components/NewsletterSection'
import LandingFooter from '../components/LandingFooter'
import '../landing.css'

export default function LandingPage() {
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
