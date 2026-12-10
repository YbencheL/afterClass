import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ac-background px-6 pb-10 text-center">
      <h1 className="text-8xl font-bold text-ac-primary sm:text-9xl">404</h1>

      <h2 className="text-2xl font-semibold text-ac-text sm:text-3xl">Oops! Page not found</h2>

      <p className="max-w-md text-sm text-ac-muted sm:text-base">
        The page you're looking for doesn't exist or may have been moved.
      </p>

      <Link
        to="/"
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-ac-primary px-6 py-3 font-medium text-ac-text transition-colors hover:bg-ac-secondary"
      >
        <ArrowLeft size={20} aria-hidden="true" />
        Back to home
      </Link>
    </section>
  )
}
