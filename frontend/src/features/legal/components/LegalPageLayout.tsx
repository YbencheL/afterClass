import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'

type LegalPageLayoutProps = {
  title: string
  lastUpdated: string
  children: ReactNode
}

export default function LegalPageLayout({ title, lastUpdated, children }: LegalPageLayoutProps) {
  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div className="relative isolate min-h-[98dvh] overflow-hidden rounded-4xl border border-ac-border bg-ac-background px-3 pb-6 pt-24 sm:px-6">
        <div className="hero-rings" aria-hidden="true" />

        <article className="mx-auto max-w-[950px] rounded-3xl border border-ac-border bg-ac-surface-elevated p-5 shadow-sm sm:p-8 lg:p-12">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-ac-primary-strong hover:underline"
          >
            <ArrowLeft size={18} />
            Back to home
          </Link>

          <header className="mb-8 border-b border-ac-border pb-6">
            <h1 className="text-3xl text-ac-text-strong sm:text-4xl lg:text-5xl">{title}</h1>

            <p className="mt-3 text-sm text-ac-muted">Last updated: {lastUpdated}</p>
          </header>

          <div className="flex flex-col gap-6 leading-relaxed text-ac-text">{children}</div>
        </article>
      </div>
    </main>
  )
}
