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
    <main className="mx-auto mt-2 max-w-[1440px] px-2 pb-2">
      <div className="relative isolate min-h-[98dvh] overflow-hidden rounded-4xl border border-[#e0d9ee] bg-[#edeaf8] px-3 pb-6 pt-24 sm:px-6">
        <div className="hero-rings" aria-hidden="true" />

        <article className="mx-auto max-w-[950px] rounded-3xl bg-white p-5 sm:p-8 lg:p-12">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-[#81719F] hover:underline"
          >
            <ArrowLeft size={18} />
            Back to home
          </Link>

          <header className="mb-8 border-b border-[#E5DFF3] pb-6">
            <h1 className="text-3xl text-[#222222] sm:text-4xl lg:text-5xl">{title}</h1>

            <p className="mt-3 text-sm text-[#777777]">Last updated: {lastUpdated}</p>
          </header>

          <div className="flex flex-col gap-6 leading-relaxed text-[#585858]">{children}</div>
        </article>
      </div>
    </main>
  )
}
