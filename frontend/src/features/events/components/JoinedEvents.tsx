import { categoryImages } from '../utils/categoryImages'
import { CalendarDays, ExternalLink, SearchX } from 'lucide-react'
import type { MyEventsFilters, JoinedEvent, ApplicationStatus } from '../types/event.types'
import { matchesDateFilter } from '../utils/eventDateFilter'
import { Link } from 'react-router'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

const statusStyles: Record<ApplicationStatus, string> = {
  pending: 'bg-[#FFF2CC] border-[#E9D18B] text-[#947322]',
  accepted: 'bg-[#E5F5E6] border-[#B3DEB7] text-[#397548]',
  rejected: 'bg-[#FBE5E7] border-[#F5B9C0] text-[#A94C55]',
  withdrawn: 'bg-[#DBE2FC] border-[#B7C5FA] text-[#43558C]',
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
}

export default function JoinedEvents({ filters, events }: JoinedEventsProps) {
  const filteredEvents = events.filter((event) => {
    const matchesLocation = event.place
      .toLowerCase()
      .includes(filters.location.trim().toLowerCase())

    const matchesCategory = filters.category === 'all' || event.category === filters.category

    const matchesStatus = filters.status === 'all' || event.my_application_status === filters.status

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
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-[#E5DEF5]">
                {events.length === 0 ? (
                  <CalendarDays size={30} className="text-[#81719F]" />
                ) : (
                  <SearchX size={30} className="text-[#81719F]" />
                )}
              </div>

              <h3 className="text-lg font-medium text-[#333333]">
                {events.length === 0 ? 'No joined events yet' : 'No matching events'}
              </h3>

              <p className="text-sm text-[#777777]">
                {events.length === 0
                  ? 'Explore activities and join your first event.'
                  : 'Try adjusting your filters to find more events.'}
              </p>
            </div>
          )}
          {filteredEvents.map((event) => {
            const { date, startTime, endTime } = formatEventDate(event.starts_at, event.ends_at)
            const status = event.my_application_status
            return (
              <div
                key={event.id}
                className="grid grid-cols-[1fr_1.3fr_1.3fr_1.6fr_1fr_0.5fr] items-center gap-4 rounded-xl border border-[#E5E5E5] bg-[#F5F3FC] px-4 py-3 text-center text-sm text-[#222222]"
              >
                <img
                  src={
                    resolveImageUrl(event.cover_image_url) ||
                    categoryImages[event.category] ||
                    categoryImages.other
                  }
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
                  text-xs font-medium ${
                    status ? statusStyles[status] : 'bg-[#EEEEEE] border-[#D4D4D4] text-[#686868]'
                  }`}
                >
                  {status ? statusLabels[status] : 'Unknown'}
                </span>

                <Link
                  to={`/events/${event.id}`}
                  aria-label={`View ${event.title} details`}
                  title="View event details"
                  className="mx-auto cursor-pointer"
                >
                  <ExternalLink size={20} />
                </Link>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
