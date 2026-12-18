import { useState } from 'react'
import { CalendarDays, Camera, MapPin, Users, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { categoryImages } from '../utils/categoryImages'
import type { ApplicationStatus, EventDetails } from '../types/event.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import EventRatingsSection from './EventRatingsSection'

type EventDetailsCardProps = {
  event: EventDetails
  isCreator: boolean
  applicationStatus: ApplicationStatus | null
  now: number
}

function formatEventDate(startsAt: string, endsAt: string) {
  const start = new Date(startsAt)
  const end = new Date(endsAt)

  const date = start.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })

  const startTime = start.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const endTime = end.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return `${date} | ${startTime} - ${endTime}`
}

export default function EventDetailsCard({
  event,
  isCreator,
  applicationStatus,
  now,
}: EventDetailsCardProps) {
  const lifecycleStatus = getEventStatus()

  const areApplicationsClosed =
    lifecycleStatus !== 'upcoming' || event.status !== 'open' || event.free_slots <= 0

  function getEventStatus() {
    const start = new Date(event.starts_at).getTime()
    const end = new Date(event.ends_at).getTime()

    if (event.status === 'cancelled' || event.state === 'cancelled') {
      return 'cancelled'
    }

    if (
      event.status === 'passed' ||
      event.state === 'passed' ||
      event.state === 'past' ||
      now >= end
    ) {
      return 'completed'
    }

    if (now >= start) {
      return 'ongoing'
    }

    return 'upcoming'
  }

  const statusStyles = {
    upcoming: 'bg-[#DBE2FC] border-[#B7C5FA] text-[#43558C]',
    ongoing: 'bg-[#E5F5E6] border-[#B3DEB7] text-[#397548]',
    completed: 'bg-[#EEEEEE] border-[#D4D4D4] text-[#686868]',
    cancelled: 'bg-[#FBE5E7] border-[#F5B9C0] text-[#A94C55]',
    pending: 'bg-[#FBF1D0C9] border-[#EDCD78] text-[#947322]',
    accepted: 'bg-[#E5F5E6] border-[#B3DEB7] text-[#397548]',
    rejected: 'bg-[#FBE5E7] border-[#F5B9C0] text-[#A94C55]',
    withdrawn: 'bg-[#DBE2FC] border-[#B7C5FA] text-[#43558C]',
  }

  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null)
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null)

  const resolvedCoverSrc = resolveImageUrl(event.cover_image_url)
  const fallbackCoverSrc = categoryImages[event.category] || categoryImages.other
  const coverSrc =
    resolvedCoverSrc && failedCoverSrc !== resolvedCoverSrc ? resolvedCoverSrc : fallbackCoverSrc
  const resolvedCreatorAvatar = resolveImageUrl(event.creator.avatar_url)
  const showCreatorAvatar = Boolean(
    resolvedCreatorAvatar && failedAvatarSrc !== resolvedCreatorAvatar,
  )

  return (
    <div
      className="custom-scrollbar flex min-w-0 flex-col gap-3 rounded-2xl
  bg-[#ffffff] p-2 xl:min-h-0 xl:overflow-y-auto"
    >
      <div className="relative shrink-0 overflow-hidden rounded-2xl">
        <img
          src={coverSrc}
          onError={() => {
            if (resolvedCoverSrc && failedCoverSrc !== resolvedCoverSrc) {
              setFailedCoverSrc(resolvedCoverSrc)
            }
          }}
          alt={event.title}
          className="aspect-video w-full object-cover rounded-2xl"
        />

        <span
          className="absolute top-3 left-3 rounded-full
          bg-white px-4 py-2 text-sm capitalize"
        >
          {event.category}
        </span>

        <div
          className="absolute top-3 right-3 flex items-center
          gap-2 rounded-full bg-white px-3 py-2 text-sm"
        >
          <Users size={16} />
          {event.accepted_count}/{event.needed_people}
        </div>
      </div>
      <div
        className="flex flex-wrap items-center justify-between
        gap-2 px-2 text-sm text-[#222222B2]
        sm:text-base xl:text-xl"
      >
        <div className="flex items-center gap-1">
          <CalendarDays size={16} className="shrink-0" />
          <span>{formatEventDate(event.starts_at, event.ends_at)}</span>
        </div>

        <div className="flex items-center gap-1">
          <MapPin size={16} className="shrink-0" />
          <span>{event.place}</span>
        </div>
      </div>
      <h2
        className="wrap-break-word px-2 text-2xl font-normal
        text-[#222222] sm:text-3xl xl:text-4xl"
      >
        {event.title}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-[#585858]">
        <div className="flex items-center gap-3">
          {showCreatorAvatar ? (
            <img
              src={resolvedCreatorAvatar}
              alt={event.creator.display_name}
              onError={() => setFailedAvatarSrc(resolvedCreatorAvatar ?? null)}
              className="size-12 shrink-0 sm:size-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-12 shrink-0 sm:size-16 items-center justify-center rounded-full bg-ac-background">
              <UserRound size={24} className="text-[#81719F]" />
            </div>
          )}

          <div className="flex flex-col">
            <span className="text-lg font-semibold text-[#222222]">
              {event.creator.display_name}
            </span>

            <span className="text-sm text-[#22222280]">Event creator</span>
          </div>
        </div>

        {/* Event status */}
        {/* Event status */}
        {/* Event and participation statuses */}
        <div
          className="flex w-full min-w-0 flex-col items-stretch gap-2
          rounded-3xl border border-[#E5DFF3] bg-[#F5F3FC]
          px-3 py-3 sm:w-auto sm:px-6 sm:items-end"
        >
          {/* Event lifecycle */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
            <span className="text-sm sm:text-lg text-[#707070]">Event status</span>

            <span
              className={`rounded-full border px-3 py-1.5 text-sm sm:px-5 sm:text-lg font-medium capitalize
      ${statusStyles[lifecycleStatus]}`}
            >
              {lifecycleStatus}
            </span>
          </div>

          {/* Participation status */}
          {!isCreator && applicationStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <span className="text-sm sm:text-lg text-[#707070]">Participation</span>

              <span
                className={`rounded-full border px-3 py-1.5 text-sm sm:px-5 sm:text-lg font-medium capitalize
            ${statusStyles[applicationStatus]}`}
              >
                {applicationStatus === 'withdrawn' ? 'Left' : applicationStatus}
              </span>
            </div>
          )}

          {areApplicationsClosed && lifecycleStatus === 'upcoming' && (
            <span className="text-sm text-[#707070]">Applications closed</span>
          )}
        </div>
      </div>
      <div className="mx-2 border-t border-[#E5E5E5]" />
      <div className="flex flex-col gap-2 px-2 pb-3">
        <h3 className="text-2xl text-[#222222]">Description</h3>

        <p className="whitespace-pre-wrap wrap-break-word text-[#222222B2]">
          {event.description || 'No description provided.'}
        </p>
      </div>
      {lifecycleStatus === 'completed' && now >= new Date(event.ends_at).getTime() && (
        <>
          <div className="mx-2 border-t border-[#E5E5E5]" />

          <div className="mx-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DFF3] bg-[#F5F3FC] px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-[#4a4559]">
              <Camera size={18} className="text-[#6e67c5]" aria-hidden="true" />
              <span>Share photos, hearts &amp; comments from this event</span>
            </div>
            <Link
              to="/memories"
              className="rounded-full bg-[#e3dcf7] px-4 py-1.5 text-xs font-medium text-[#442477] transition-colors hover:bg-[#d5cbf0]"
            >
              Open Memories
            </Link>
          </div>

          <EventRatingsSection key={event.id} event={event} now={now} />
        </>
      )}
    </div>
  )
}
