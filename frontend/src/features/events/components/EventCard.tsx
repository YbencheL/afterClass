import { CalendarDays, MapPin, UsersRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Event } from '../types/event.types'
import { categoryImages } from '../utils/categoryImages'
import { Link } from 'react-router'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

type EventCardProps = {
  event: Event
  onJoin: (event: Event) => void
  joinStatus?: string
  isJoining?: boolean
  joinDisabled?: boolean
  joinError?: string
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
})

function CardImage({
  src,
  className,
  fallback,
}: {
  src: string | null
  className: string
  fallback: ReactNode
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) return fallback

  return (
    <img src={src} alt="" loading="lazy" className={className} onError={() => setFailed(true)} />
  )
}

export default function EventCard({
  event,
  onJoin,
  joinStatus,
  isJoining,
  joinDisabled,
  joinError,
}: EventCardProps) {
  const start = new Date(event.starts_at)
  const end = new Date(event.ends_at)
  const spansDays = start.toDateString() !== end.toDateString()
  const organizer = event.creator.display_name || event.creator.username
  const initials = organizer
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name[0])
    .join('')

  const statusColors: Record<string, string> = {
    Joined: 'bg-[#a7e3ba] text-[#14532d] border-[#65bc8c]',

    'Request pending': 'bg-[#f3d28a] text-[#78350f] border-[#d9a94d]',

    'Request declined': 'bg-[#efb1bb] text-[#881337] border-[#d77c91]',

    'Event full': 'bg-[#d2d5df] text-[#414552] border-[#aeb3c1]',

    'Your event': 'bg-[#ccb8eb] text-[#4c1d95] border-[#a991d5]',
  }

  const buttonColors =
    (joinStatus && statusColors[joinStatus]) || 'bg-[#d5c5ef] text-[#442477] border-[#b8a0df]'

  return (
    <main
      className="
    relative flex w-full min-w-0 flex-col
    rounded-3xl border border-white/70
    bg-[#faf9fc] p-1 text-zinc-900
    shadow-[0_2px_14px_#35265b15]
    transition-all duration-300 ease-out
    hover:z-10 hover:scale-[1.025]
    hover:shadow-[0_18px_38px_rgba(53,38,91,0.24)]
    motion-reduce:transition-none
    motion-reduce:hover:scale-100
  "
    >
      <Link
        to={`/events/${event.id}`}
        className="relative aspect-[2.17/1] min-h-28 max-h-64 overflow-hidden rounded-[1.2rem] bg-linear-to-br from-[#eee8fa] via-[#ded6f2] to-[#d0daf7]"
      >
        <CardImage
          key={event.cover_image_url}
          src={resolveImageUrl(event.cover_image_url) ?? null}
          className="absolute inset-0 size-full object-cover"
          fallback={
            <img
              src={categoryImages[event.category] ?? categoryImages.other}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
          }
        />

        <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-1.5 text-sm leading-tight">
          <span className="max-w-full rounded-full bg-white px-3 py-1.5 wrap-break-word capitalize">
            {event.category}
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 font-medium tabular-nums">
            <UsersRound aria-hidden="true" className="size-4" />
            <span aria-hidden="true">
              {event.accepted_count}/{event.needed_people}
            </span>
            <span className="sr-only">
              {event.accepted_count} of {event.needed_people} spots filled
            </span>
          </span>
        </div>
      </Link>
      <div className="flex flex-1 flex-col px-3.5 pt-2.5 pb-7">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-sm leading-snug text-zinc-600">
          <div className="flex items-start gap-1">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>
              <time dateTime={event.starts_at}>
                {dateFormat.format(start)} | {timeFormat.format(start)}
              </time>
              {' – '}
              <time dateTime={event.ends_at}>
                {spansDays && `${dateFormat.format(end)} | `}
                {timeFormat.format(end)}
              </time>
            </span>
          </div>
          <div className="flex min-w-0 items-start gap-1">
            <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 wrap-break-word">{event.place}</span>
          </div>
        </div>

        <h2
          title={event.title}
          className="truncate max-w-[40ch] mt-1 mb-3 text-xl leading-tight wrap-break-word sm:text-2xl"
        >
          {event.title}
        </h2>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <CardImage
              key={event.creator.avatar_url}
              src={resolveImageUrl(event.creator.avatar_url) ?? null}
              className="size-10 shrink-0 rounded-full object-cover"
              fallback={
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-medium text-violet-800 uppercase"
                >
                  {initials}
                </span>
              }
            />
            <div className="min-w-0 leading-tight">
              <p
                title={organizer}
                className="truncate max-w-[10ch] text-sm font-medium wrap-break-word "
              >
                {organizer}
              </p>
              <p className="text-xs text-zinc-600">Organizer</p>
            </div>
          </div>

          <div className="flex items-center gap-x-2.5 gap-y-1">
            {joinStatus ? (
              <span className={`rounded-full border px-3 py-2 text-sm font-medium ${buttonColors}`}>
                {joinStatus}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onJoin(event)}
                disabled={joinDisabled || isJoining}
                className="min-h-11 cursor-pointer rounded-full border border-[#b8a0df] bg-[#d5c5ef] px-4 py-2 text-sm text-[#442477] transition-colors hover:bg-[#c6b1e8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-default disabled:opacity-65"
              >
                {isJoining ? 'Sending request…' : 'Join Event'}
              </button>
            )}
          </div>
        </div>
        {joinError && (
          <p
            role="alert"
            className="mt-2 text-sm text-red-800 font-medium absolute bottom-2 right-3"
          >
            {joinError}
          </p>
        )}
      </div>
    </main>
  )
}
