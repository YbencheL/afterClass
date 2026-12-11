import Button from '../../../shared/ui/Button'

type EventsPaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

// const buttonClass =
//   'cursor-pointer rounded-full border border-[#d7c9f0] bg-white/90 px-4 py-2 text-sm font-medium hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-default disabled:opacity-45 disabled:hover:bg-white/90'

export default function EventsPagination({
  page,
  totalPages,
  onPageChange,
}: EventsPaginationProps) {
  return (
    <nav
      aria-label="Event pages"
      className="flex flex-wrap items-center justify-center gap-3 sm:gap-5"
    >
      <Button variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </Button>

      <span className="text-sm tabular-nums text-zinc-700">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  )
}
