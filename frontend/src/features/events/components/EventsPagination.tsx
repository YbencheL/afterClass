import Button from '../../../shared/ui/Button'

type EventsPaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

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

      <span className="text-sm tabular-nums text-ac-muted">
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
