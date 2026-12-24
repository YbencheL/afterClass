import { categoryImages } from '../utils/categoryImages'
import { CalendarDays, ExternalLink, SearchX } from 'lucide-react'
import type { MyEventsFilters, JoinedEvent, ApplicationStatus } from '../types/event.types'
import { matchesDateFilter } from '../utils/eventDateFilter'
import { Link } from 'react-router'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import Button from '../../../shared/ui/Button'

const statusStyles: Record<ApplicationStatus, string> = {
  pending:
    'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-900/60 dark:text-amber-200',
  accepted:
    'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900/60 dark:text-emerald-200',
  rejected:
    'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-900/60 dark:text-rose-200',
  withdrawn:
    'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-900/60 dark:text-indigo-200',
}

const statusLabels: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Left',
}

function formatEventDate(startsAt: string, endsAt: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)

  const date = start.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const startTime = start.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const endTime = end.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return { date, startTime, endTime }
}

type JoinedEventsProps = {
  filters: MyEventsFilters
  events: JoinedEvent[]
  hasActiveFilters?: boolean
  onResetFilters?: () => void
}

export default function JoinedEvents({
  filters,
  events,
  hasActiveFilters = false,
  onResetFilters,
}: JoinedEventsProps) {
  const filteredEvents = events.filter((event) => {
    const matchesLocation = event.place
      .toLowerCase()
      .includes(filters.location.trim().toLowerCase())

    const matchesCategory = filters.category === 'all' || event.category === filters.category

    const matchesStatus = filters.status === 'all' || event.my_application_status === filters.status

    const matchesDate = matchesDateFilter(event.starts_at, filters.date)

    return matchesLocation && matchesCategory && matchesStatus && matchesDate
  })
  const emptyState = (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-ac-secondary">
        {events.length === 0 ? (
          <CalendarDays size={30} className="text-ac-primary-strong" />
        ) : (
          <SearchX size={30} className="text-ac-primary-strong" />
        )}
      </div>

      <h3 className="text-lg font-medium text-ac-text-strong">
        {events.length === 0 ? 'No joined events yet' : 'No matching events'}
      </h3>

      <p className="text-sm text-ac-muted">
        {events.length === 0
          ? 'Explore activities and join your first event.'
          : 'Try adjusting your filters to find more events.'}
      </p>

      {events.length === 0 ? (
        <Link
          to="/explore"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-ac-secondary px-5 py-2 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-primary-strong hover:text-ac-on-primary"
        >
          Explore events
        </Link>
      ) : (
        hasActiveFilters &&
        onResetFilters && (
          <Button onClick={onResetFilters} className="mt-2">
            Clear filters
          </Button>
        )
      )}
    </div>
  )

  return (
    <>
      {/* Mobile card list */}
      <div className="flex flex-col gap-3 md:hidden">
        {filteredEvents.length === 0
          ? emptyState
          : filteredEvents.map((event) => {
              const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
              const status = event.my_application_status
              return (
                <article
                  key={event.id}
                  className="flex flex-col gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated p-3 text-sm text-ac-text"
                >
                  <div className="flex items-start gap-3">
                    <Link to={`/events/${event.id}`} className="shrink-0">
                      <img
                        src={
                          resolveImageUrl(event.cover_image_url) ||
                          categoryImages[event.category] ||
                          categoryImages.other
                        }
                        alt={event.title}
                        className="size-20 rounded-xl object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/events/${event.id}`}
                          className="line-clamp-2 text-base font-medium text-ac-text-strong hover:text-ac-primary-strong hover:underline"
                        >
                          {event.title}
                        </Link>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            status
                              ? statusStyles[status]
                              : 'border-ac-border-strong bg-ac-surface text-ac-muted'
                          }`}
                        >
                          {status ? statusLabels[status] : 'Unknown'}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-ac-muted">{event.place}</p>
                      <p className="mt-0.5 text-xs text-ac-muted">
                        {date} · {startTime} - {endTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end border-t border-ac-border pt-2 text-xs">
                    <Link
                      to={`/events/${event.id}`}
                      className="inline-flex items-center gap-1 font-medium text-ac-primary-strong hover:underline"
                    >
                      Details <ExternalLink size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
      </div>

      {/* Desktop table */}
      <div className="hidden w-full overflow-x-auto md:block">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_1fr_0.5fr] items-center gap-4 px-4 pb-6 pt-4 text-center text-sm text-ac-muted">
            <span>Event image</span>
            <span>Event title</span>
            <span>Event location</span>
            <span>Event date/time</span>
            <span>Status</span>
            <span>Details</span>
          </div>
          <div className="flex flex-col gap-3">
            {filteredEvents.length === 0 && emptyState}
            {filteredEvents.map((event) => {
              const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
              const status = event.my_application_status
              return (
                <div
                  key={event.id}
                  className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-ac-border bg-ac-surface-elevated px-4 py-3 text-center text-sm text-ac-text transition-colors hover:bg-ac-hover"
                >
                  <Link to={`/events/${event.id}`} className="block">
                    <img
                      src={
                        resolveImageUrl(event.cover_image_url) ||
                        categoryImages[event.category] ||
                        categoryImages.other
                      }
                      alt={event.title}
                      className="h-20 w-full rounded-lg object-cover"
                    />
                  </Link>

                  <Link
                    to={`/events/${event.id}`}
                    className="font-medium text-ac-text-strong transition-colors hover:text-ac-primary-strong hover:underline"
                  >
                    {event.title}
                  </Link>

                  <span>{event.place}</span>

                  <div className="flex flex-wrap items-center justify-center gap-1">
                    <span>{date} |</span>
                    <span>
                      {startTime} - {endTime}
                    </span>
                  </div>

                  <span
                    className={`mx-auto rounded-full border px-3 py-1
                    text-xs font-medium ${
                      status
                        ? statusStyles[status]
                        : 'bg-ac-surface border-ac-border-strong text-ac-muted'
                    }`}
                  >
                    {status ? statusLabels[status] : 'Unknown'}
                  </span>

                  <Link
                    to={`/events/${event.id}`}
                    aria-label={`View ${event.title} details`}
                    title="View event details"
                    className="mx-auto cursor-pointer rounded-full p-1.5 text-ac-text transition-colors hover:bg-ac-secondary"
                  >
                    <ExternalLink size={20} />
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
