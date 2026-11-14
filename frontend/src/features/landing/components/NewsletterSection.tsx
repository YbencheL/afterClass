import { useState } from 'react'

export default function NewsletterSection() {
  const [status, setStatus] = useState('')
  return (
    <section
      aria-labelledby="newsletter-title"
      className="relative z-10 px-6 pb-6 pt-12 text-center"
    >
      <h2 id="newsletter-title" className="text-[clamp(1.9rem,3.4vw,2.5rem)] tracking-[-0.04em]">
        Newsletter
      </h2>
      <p className="mt-1 text-lg text-[#64616a]">Join our newsletter to stay up!</p>
      <form
        className="mx-auto mt-5 flex max-w-[425px] gap-2 rounded-2xl border border-[#aaa7af] bg-white p-1.5"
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
            className="w-full rounded-lg px-3 py-2 text-base placeholder:text-[#aaa]"
          />
        </label>
        <button
          className="rounded-lg border border-[#b9b6c4] bg-[#e6e5f5] px-7 py-1.5 text-sm hover:bg-[#d9d3f3]"
          type="submit"
        >
          Join
        </button>
      </form>
      <p id="newsletter-note" className="mt-3 text-xs text-[#716879]">
        Newsletter signup is coming soon.
      </p>
      <p role="status" className="mt-2 text-sm text-[#58466e]">
        {status}
      </p>
    </section>
  )
}
