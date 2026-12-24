import { useState } from 'react'

export default function NewsletterSection() {
  const [status, setStatus] = useState('')
  return (
    <section
      aria-labelledby="newsletter-title"
      className="relative z-10 px-6 pb-6 pt-12 text-center"
    >
      <h2
        id="newsletter-title"
        className="text-[clamp(1.9rem,3.4vw,2.5rem)] tracking-[-0.04em] text-ac-text-strong"
      >
        Newsletter
      </h2>
      <p className="mt-1 text-lg text-ac-muted">Join our newsletter to stay up!</p>
      <form
        className="mx-auto mt-5 flex max-w-[425px] gap-2 rounded-2xl border border-ac-border-strong bg-ac-input p-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          setStatus('You have not been subscribed. The newsletter is not connected yet.')
        }}
        aria-describedby="newsletter-note"
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Your email address</span>
          <input
            type="email"
            name="newsletterEmail"
            autoComplete="email"
            placeholder="Enter your email"
            required
            className="w-full rounded-lg bg-transparent px-3 py-2 text-base text-ac-text placeholder:text-ac-muted/80 outline-none"
          />
        </label>
        <button
          className="cursor-pointer rounded-lg border border-ac-border-strong bg-ac-secondary px-7 py-1.5 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
          type="submit"
        >
          Join
        </button>
      </form>
      <p id="newsletter-note" className="mt-3 text-xs text-ac-muted">
        Newsletter signup is coming soon.
      </p>
      <p role="status" className="mt-2 text-sm text-ac-text">
        {status}
      </p>
    </section>
  )
}
