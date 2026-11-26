import { categoryImages } from '../utils/categoryImages'
import { ExternalLink, SearchX } from 'lucide-react'
import type { MyEventsFilters } from '../types/event.types'
import { matchesDateFilter } from '../utils/eventDateFilter'

type CreatedEventsProps = {
  filters: MyEventsFilters
}

const fakeEvents = [
  {
    id: '1',
    title: 'Football Match',
    category: 'sports',
    place: 'Campus football field',
    starts_at: '2026-12-10T17:00:00Z',
    ends_at: '2026-12-10T19:00:00Z',
    needed_people: 10,
    accepted_count: 4,
    pending_requests: 3,
    status: 'open',
  },
  {
    id: '2',
    title: 'Chess & Chill',
    category: 'games',
    place: 'Campus common room',
    starts_at: '2026-11-20T14:00:00Z',
    ends_at: '2026-11-20T16:00:00Z',
    needed_people: 8,
    accepted_count: 6,
    pending_requests: 0,
    status: 'completed',
  },
  {
    id: '3',
    title: 'Coffee & Coding',
    category: 'technology',
    place: 'Computer lab',
    starts_at: '2026-11-15T10:00:00Z',
    ends_at: '2026-11-15T13:00:00Z',
    needed_people: 12,
    accepted_count: 5,
    pending_requests: 0,
    status: 'cancelled',
  },
]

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
function getEventStatus(status: string, startsAt: string, endsAt: string): EventLifecycleStatus {
  const now = new Date()
  const start = new Date(startsAt)
  const end = new Date(endsAt)

  if (status === 'cancelled') {
    return 'cancelled'
  }

  if (status === 'completed' || now >= end) {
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

export default function CreatedEvents({ filters }: CreatedEventsProps) {
  const filteredEvents = fakeEvents.filter((event) => {
    const status = getEventStatus(event.status, event.starts_at, event.ends_at)

    const matchesLocation = event.place
      .toLowerCase()
      .includes(filters.location.trim().toLowerCase())

    const matchesCategory = filters.category === 'all' || event.category === filters.category

    const matchesStatus = filters.status === 'all' || status === filters.status

    const matchesDate = matchesDateFilter(event.starts_at, filters.date)

    return matchesLocation && matchesCategory && matchesStatus && matchesDate
  })
  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[1000px]">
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
          {filteredEvents.length === 0 && (
            <div
              className="flex flex-col items-center
    justify-center gap-3 py-24 text-center"
            >
              <div
                className="flex size-16 items-center
      justify-center rounded-full bg-[#E5DEF5]"
              >
                <SearchX size={30} className="text-[#81719F]" />
              </div>

              <h3 className="text-lg font-medium text-[#333333]">No events found</h3>

              <p className="text-sm text-[#777777]">
                Try adjusting your filters to find more events.
              </p>
            </div>
          )}
          {filteredEvents.map((event) => {
            const status = getEventStatus(event.status, event.starts_at, event.ends_at)
            const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
            return (
              <div
                key={event.id}
                className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_0.7fr_0.7fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F3FC] px-3 py-3 text-center text-sm text-[#222222]"
              >
                <img
                  src={categoryImages[event.category]}
                  alt={event.title}
                  className="h-20 w-full rounded-lg object-cover"
                />
                <span>{event.title}</span>

                <span>{event.place}</span>

                <div className="flex flex-wrap items-center justify-center gap-1">
                  <span>{date} | </span>

                  <span className="">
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
                    event.pending_requests > 0
                      ? 'bg-[#E2DCF5] border-[#B4A4E5] text-[#45365B]'
                      : 'bg-[#EEEEEE] border-[#D4D4D4] text-[#969696]'
                  }`}
                >
                  {event.pending_requests}
                </span>

                <span
                  className={`mx-auto rounded-full border px-3 py-1
                  text-xs font-medium capitalize ${statusStyles[status]}`}
                >
                  {status}
                </span>

                <button
                  type="button"
                  aria-label={`View ${event.title} details`}
                  className="mx-auto cursor-pointer"
                >
                  <ExternalLink size={20} />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
