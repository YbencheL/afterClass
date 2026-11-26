import { categoryImages } from '../utils/categoryImages'
import { ExternalLink, SearchX } from 'lucide-react'
import type { MyEventsFilters } from '../types/event.types'
import { matchesDateFilter } from '../utils/eventDateFilter'

type ParticipationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

const statusStyles: Record<ParticipationStatus, string> = {
  pending: 'bg-[#FFF2CC] border-[#E9D18B] text-[#947322]',
  accepted: 'bg-[#E5F5E6] border-[#B3DEB7] text-[#397548]',
  rejected: 'bg-[#FBE5E7] border-[#F5B9C0] text-[#A94C55]',
  withdrawn: 'bg-[#DBE2FC] border-[#B7C5FA] text-[#43558C]',
}

const statusLabels: Record<ParticipationStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Left',
}

type CreatedEventsProps = {
  filters: MyEventsFilters
}

const fakeJoinedEvents = [
  {
    id: '1',
    title: 'Football Tournament',
    category: 'sports',
    place: 'Campus football field',
    starts_at: '2026-12-12T16:00:00Z',
    ends_at: '2026-12-12T18:00:00Z',
    status: 'pending' as ParticipationStatus,
  },
  {
    id: '2',
    title: 'Chess Competition',
    category: 'games',
    place: 'Common room',
    starts_at: '2026-11-20T14:00:00Z',
    ends_at: '2026-11-20T16:00:00Z',
    status: 'accepted' as ParticipationStatus,
  },
  {
    id: '3',
    title: 'Coding Workshop',
    category: 'technology',
    place: 'Computer lab',
    starts_at: '2026-11-18T10:00:00Z',
    ends_at: '2026-11-18T12:00:00Z',
    status: 'rejected' as ParticipationStatus,
  },
  {
    id: '4',
    title: 'Gaming Session',
    category: 'games',
    place: 'Gaming room',
    starts_at: '2026-11-15T15:00:00Z',
    ends_at: '2026-11-15T17:00:00Z',
    status: 'withdrawn' as ParticipationStatus,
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

type JoinedEventsProps = {
  filters: MyEventsFilters
}

export default function JoinedEvents({ filters }: JoinedEventsProps) {
  const filteredEvents = fakeJoinedEvents.filter((event) => {
    const matchesLocation = event.place
      .toLowerCase()
      .includes(filters.location.trim().toLowerCase())

    const matchesCategory = filters.category === 'all' || event.category === filters.category

    const matchesStatus = filters.status === 'all' || event.status === filters.status

    const matchesDate = matchesDateFilter(event.starts_at, filters.date)

    return matchesLocation && matchesCategory && matchesStatus && matchesDate
  })
  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[1000px]">
        <div className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_1fr_0.5fr] items-center gap-4 px-4 pb-6 pt-4 text-center text-sm text-[#777777]">
          <span>Event image</span>
          <span>Event title</span>
          <span>Event location</span>
          <span>Event date/time</span>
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
            const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)

            return (
              <div
                key={event.id}
                className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F3FC] px-4 py-3 text-center text-sm text-[#222222]"
              >
                <img
                  src={categoryImages[event.category]}
                  alt={event.title}
                  className="h-20 w-full rounded-lg object-cover"
                />

                <span>{event.title}</span>

                <span>{event.place}</span>

                <div className="flex flex-wrap items-center justify-center gap-1">
                  <span>{date} |</span>
                  <span>
                    {startTime} - {endTime}
                  </span>
                </div>

                <span
                  className={`mx-auto rounded-full border px-3 py-1
            text-xs font-medium ${statusStyles[event.status]}`}
                >
                  {statusLabels[event.status]}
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
