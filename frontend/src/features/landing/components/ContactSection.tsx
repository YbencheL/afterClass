import { useState } from 'react'
import { Mail, MessageCircle, Phone } from 'lucide-react'

export default function ContactSection() {
  const [status, setStatus] = useState('')
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative">
      <h2 id="contact-title" className="section-heading">
        Contact us
      </h2>
      <div className="contact-panel grid items-center gap-10 px-7 py-10 md:grid-cols-2 md:gap-16 md:px-[9%] md:py-12">
        <div className="contact-art relative mx-auto grid aspect-square w-full max-w-[340px] place-items-center">
          <div className="dot-pattern contact-dots" aria-hidden="true" />
          <div className="absolute inset-3 rounded-full bg-white/90" aria-hidden="true" />
          <div className="contact-envelope" aria-hidden="true">
            <div className="envelope-letter" />
            <div className="envelope-front" />
          </div>
          <MessageCircle
            className="contact-bubble absolute left-0 top-[35%] -rotate-12"
            size={60}
            strokeWidth={1.4}
            aria-hidden="true"
          />
          <Mail
            className="contact-bubble absolute left-[12%] top-[19%] -rotate-12"
            size={46}
            strokeWidth={1.4}
            aria-hidden="true"
          />
          <Phone
            className="absolute right-0 top-[36%] rotate-12 text-[#7961a9]"
            size={105}
            strokeWidth={1.7}
            aria-hidden="true"
          />
        </div>
        <form
          className="mx-auto w-full max-w-[405px]"
          onSubmit={(event) => {
            event.preventDefault()
            setStatus('Your message was not sent. Contact is not connected yet.')
          }}
          aria-describedby="contact-note"
        >
          <h3 className="mb-3 text-xl text-[#514e56]">Please fill these fields</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className="sr-only">First name</span>
              <input
                autoComplete="given-name"
                name="firstName"
                placeholder="First name"
                required
                className="landing-input"
              />
            </label>
            <label>
              <span className="sr-only">Last name</span>
              <input
                autoComplete="family-name"
                name="lastName"
                placeholder="Last name"
                required
                className="landing-input"
              />
            </label>
          </div>
          <label className="mt-3 block">
            <span className="sr-only">Email</span>
            <input
              type="email"
              autoComplete="email"
              name="email"
              placeholder="Email"
              required
              className="landing-input"
            />
          </label>
          <label className="mt-3 block">
            <span className="sr-only">Message</span>
            <textarea
              name="message"
              placeholder="Message..."
              rows={5}
              required
              className="landing-input resize-y"
            />
          </label>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p id="contact-note" className="text-xs text-[#655b78]">
              Preview only — messages aren’t sent yet.
            </p>
            <button
              type="submit"
              className="rounded-full bg-[#9586e3] px-5 py-2 text-sm text-white hover:bg-[#7d6bd1]"
            >
              Send message
            </button>
          </div>
          <p role="status" className="mt-2 text-sm text-[#58466e]">
            {status}
          </p>
        </form>
      </div>
    </section>
  )
}
