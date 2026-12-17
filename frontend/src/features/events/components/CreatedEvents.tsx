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
  upcoming: 'bg-[#DBE2FC] border-[#B7C5FA] text-[#43558C]',
  ongoing: 'bg-[#E5F5E6] border-[#B3DEB7] text-[#397548]',
  completed: 'bg-[#EEEEEE] border-[#D4D4D4] text-[#686868]',
  cancelled: 'bg-[#FBE5E7] border-[#F5B9C0] text-[#A94C55]',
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
      <div className="flex size-16 items-center justify-center rounded-full bg-[#E5DEF5]">
        {events.length === 0 ? (
          <CalendarDays size={30} className="text-[#81719F]" />
        ) : (
          <SearchX size={30} className="text-[#81719F]" />
        )}
      </div>

      <h3 className="text-lg font-medium text-[#333333]">
        {events.length === 0 ? 'No created events yet' : 'No matching events'}
      </h3>

      <p className="text-sm text-[#777777]">
        {events.length === 0
          ? 'Create your first event and bring people together.'
          : 'Try adjusting your filters to find more events.'}
      </p>

      {events.length === 0 ? (
        <Link
          to="/events/new"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-ac-secondary px-5 py-2 text-sm font-medium text-ac-text transition-colors hover:bg-ac-primary"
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
                  className="flex flex-col gap-3 rounded-2xl border border-[#E5E5E5] bg-[#F5F3FC] p-3 text-sm text-[#222222]"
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
                          className="line-clamp-2 text-base font-medium text-[#222222] hover:text-[#584189] hover:underline"
                        >
                          {event.title}
                        </Link>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status]}`}
                        >
                          {status}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-[#666666]">{event.place}</p>
                      <p className="mt-0.5 text-xs text-[#666666]">
                        {date} · {startTime} - {endTime}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E5DFF3] pt-2.5 text-xs text-[#555555]">
                    <div className="flex items-center gap-3">
                      <span>
                        Members: {event.accepted_count}/{event.needed_people}
                      </span>
                      <span>
                        Requests:{' '}
                        <strong className={event.pending_count > 0 ? 'text-[#45365B]' : ''}>
                          {event.pending_count}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {status === 'upcoming' && event.status === 'open' && (
                        <Link
                          to={`/events/${event.id}/edit`}
                          className="inline-flex items-center gap-1 font-medium text-[#584189] hover:underline"
                        >
                          Edit <Pencil size={13} aria-hidden="true" />
                        </Link>
                      )}
                      <Link
                        to={`/events/${event.id}`}
                        className="inline-flex items-center gap-1 font-medium text-[#584189] hover:underline"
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
          <div className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_0.7fr_0.7fr_1fr_0.5fr] items-center gap-4 px-4 pb-6 pt-4 text-center text-sm text-[#777777]">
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
                  className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_0.7fr_0.7fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F3FC] px-3 py-3 text-center text-sm text-[#222222] transition-colors hover:bg-[#EEEAF9]"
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
                    className="font-medium transition-colors hover:text-[#584189] hover:underline"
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
                        ? 'bg-[#E2DCF5] border-[#B4A4E5] text-[#45365B]'
                        : 'bg-[#EEEEEE] border-[#D4D4D4] text-[#969696]'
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
                        className="cursor-pointer rounded-full p-1.5 text-[#584189] transition-colors hover:bg-[#DED7EF]"
                      >
                        <Pencil size={17} />
                      </Link>
                    )}
                    <Link
                      to={`/events/${event.id}`}
                      aria-label={`View ${event.title} details`}
                      title="View event details"
                      className="cursor-pointer rounded-full p-1.5 transition-colors hover:bg-[#DED7EF]"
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
