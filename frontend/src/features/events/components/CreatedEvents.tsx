import { categoryImages } from '../utils/categoryImages'
import { ExternalLink, Pencil, SearchX, CalendarDays } from 'lucide-react'
import { matchesDateFilter } from '../utils/eventDateFilter'
import type { MyEventsFilters, CreatedEvent } from '../types/event.types'
import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import Button from '../../../shared/ui/Button'

type CreatedEventsProps = {
  filters: MyEventsFilters
  events: CreatedEvent[]
  hasActiveFilters?: boolean
  onResetFilters?: () => void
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

type EventLifecycleStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
function getEventStatus(event: CreatedEvent, now: number): EventLifecycleStatus {
  const start = new Date(event.starts_at).getTime()
  const end = new Date(event.ends_at).getTime()

  if (event.status === 'cancelled' || event.state === 'cancelled') {
    return 'cancelled'
  }

  if (event.status === 'passed' || event.state === 'passed' || now >= end) {
    return 'completed'
  }

  if (now >= start) {
    return 'ongoing'
  }

  return 'upcoming'
}

const statusStyles: Record<EventLifecycleStatus, string> = {
  upcoming:
    'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-900/60 dark:text-indigo-200',
  ongoing:
    'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900/60 dark:text-emerald-200',
  completed: 'bg-ac-surface border-ac-border-strong text-ac-muted',
  cancelled:
    'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-900/60 dark:text-rose-200',
}

export default function CreatedEvents({
  filters,
  events,
  hasActiveFilters = false,
  onResetFilters,
}: CreatedEventsProps) {
  const [now, setNow] = useState(() => Date.now())
  const filteredEvents = events.filter((event) => {
    const status = getEventStatus(event, now)
    const matchesLocation = event.place
      .toLowerCase()
      .includes(filters.location.trim().toLowerCase())

    const matchesCategory = filters.category === 'all' || event.category === filters.category

    const matchesStatus = filters.status === 'all' || status === filters.status

    const matchesDate = matchesDateFilter(event.starts_at, filters.date)

    return matchesLocation && matchesCategory && matchesStatus && matchesDate
  })
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])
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
        {events.length === 0 ? 'No created events yet' : 'No matching events'}
      </h3>

      <p className="text-sm text-ac-muted">
        {events.length === 0
          ? 'Create your first event and bring people together.'
          : 'Try adjusting your filters to find more events.'}
      </p>

      {events.length === 0 ? (
        <Link
          to="/events/new"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-ac-secondary px-5 py-2 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-primary-strong hover:text-ac-on-primary"
        >
          Create event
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
              const status = getEventStatus(event, now)
              const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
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
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status]}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-ac-muted">{event.place}</p>
                      <p className="mt-0.5 text-xs text-ac-muted">
                        {date} · {startTime} - {endTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-ac-border pt-2.5 text-xs text-ac-muted">
                    <div className="flex items-center gap-3">
                      <span>
                        Members: {event.accepted_count}/{event.needed_people}
                      </span>
                      <span>
                        Requests:{' '}
                        <strong className={event.pending_count > 0 ? 'text-ac-primary-strong' : ''}>
                          {event.pending_count}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {status === 'upcoming' && event.status === 'open' && (
                        <Link
                          to={`/events/${event.id}/edit`}
                          className="inline-flex items-center gap-1 font-medium text-ac-primary-strong hover:underline"
                        >
                          Edit <Pencil size={13} aria-hidden="true" />
                        </Link>
                      )}
                      <Link
                        to={`/events/${event.id}`}
                        className="inline-flex items-center gap-1 font-medium text-ac-primary-strong hover:underline"
                      >
                        Details <ExternalLink size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
      </div>

      {/* Desktop table */}
      <div className="hidden w-full overflow-x-auto md:block">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_0.7fr_0.7fr_1fr_0.5fr] items-center gap-4 px-4 pb-6 pt-4 text-center text-sm text-ac-muted">
            <span>Event image</span>
            <span>Event title</span>
            <span>Event location</span>
            <span>Event date/time</span>
            <span>Members</span>
            <span>Requests</span>
            <span>Status</span>
            <span>Details</span>
          </div>
          <div className="flex flex-col gap-3">
            {filteredEvents.length === 0 && emptyState}
            {filteredEvents.map((event) => {
              const status = getEventStatus(event, now)
              const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
              return (
                <div
                  key={event.id}
                  className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_0.7fr_0.7fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-ac-border bg-ac-surface-elevated px-3 py-3 text-center text-sm text-ac-text transition-colors hover:bg-ac-hover"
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
                    <span>{date} | </span>

                    <span>
                      {startTime}
                      {' - '}
                      {endTime}
                    </span>
                  </div>
                  <span>
                    {event.accepted_count}/{event.needed_people}
                  </span>

                  <span
                    className={`mx-auto flex size-9 items-center justify-center
                    rounded-full border text-sm font-medium ${
                      event.pending_count > 0
                        ? 'bg-ac-secondary border-ac-primary text-ac-text-strong'
                        : 'bg-ac-surface border-ac-border text-ac-muted'
                    }`}
                  >
                    {event.pending_count}
                  </span>

                  <span
                    className={`mx-auto rounded-full border px-3 py-1
                    text-xs font-medium capitalize ${statusStyles[status]}`}
                  >
                    {status}
                  </span>

                  <div className="mx-auto flex items-center justify-center gap-1.5">
                    {status === 'upcoming' && event.status === 'open' && (
                      <Link
                        to={`/events/${event.id}/edit`}
                        aria-label={`Edit ${event.title}`}
                        title="Edit event"
                        className="cursor-pointer rounded-full p-1.5 text-ac-primary-strong transition-colors hover:bg-ac-secondary"
                      >
                        <Pencil size={17} />
                      </Link>
                    )}
                    <Link
                      to={`/events/${event.id}`}
                      aria-label={`View ${event.title} details`}
                      title="View event details"
                      className="cursor-pointer rounded-full p-1.5 text-ac-text transition-colors hover:bg-ac-secondary"
                    >
                      <ExternalLink size={19} />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
