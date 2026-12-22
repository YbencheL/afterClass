import { useState } from 'react'
import {
  CalendarDays,
  CalendarPlus,
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Images,
  MapPin,
  Users,
  UserRound,
} from 'lucide-react'
import { buildGoogleCalendarUrl, downloadEventIcs } from '../utils/calendarExport'
import { Link } from 'react-router'
import type { ApplicationStatus, EventDetails } from '../types/event.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import {
  getEventFallbackImage,
  getEventGalleryUrls,
  useHoverSlideshow,
} from '../utils/eventImages'
import EventImagesModal from './EventImagesModal'
import EventRatingsSection from './EventRatingsSection'
import UserProfileModal from '../../profiles/components/UserProfileModal'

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

  const [failedGalleryUrls, setFailedGalleryUrls] = useState<string[]>([])
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null)
  const [isCreatorProfileOpen, setIsCreatorProfileOpen] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [isImageHovered, setIsImageHovered] = useState(false)
  const [isControlHovered, setIsControlHovered] = useState(false)
  const [isGalleryOpen, setIsGalleryOpen] = useState(false)

  const fallbackCoverSrc = getEventFallbackImage(event.category)
  const galleryUrls = getEventGalleryUrls(event)
  const hasMultipleImages = galleryUrls.length > 1
  const safeImageIndex = activeImageIndex < galleryUrls.length ? activeImageIndex : 0

  useHoverSlideshow(
    galleryUrls.length,
    isImageHovered && !isControlHovered && !isGalleryOpen,
    () => setActiveImageIndex((prev) => (prev + 1) % galleryUrls.length),
    700,
    2500,
  )

  function resolveGallerySrc(url: string) {
    return failedGalleryUrls.includes(url) ? fallbackCoverSrc : url
  }

  const resolvedCreatorAvatar = resolveImageUrl(event.creator.avatar_url)
  const showCreatorAvatar = Boolean(
    resolvedCreatorAvatar && failedAvatarSrc !== resolvedCreatorAvatar,
  )

  return (
    <div
      className="custom-scrollbar flex min-w-0 flex-col gap-3 rounded-2xl
  bg-[#ffffff] p-2 xl:min-h-0 xl:overflow-y-auto"
    >
      <div
        onMouseEnter={() => setIsImageHovered(true)}
        onMouseLeave={() => {
          setIsImageHovered(false)
          setIsControlHovered(false)
          setActiveImageIndex(0)
        }}
        className="group/hero relative shrink-0 aspect-video w-full overflow-hidden rounded-2xl bg-[#ece7fa]"
      >
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          aria-label={
            hasMultipleImages
              ? `Open gallery (${galleryUrls.length} photos) for ${event.title}`
              : `Open photo for ${event.title}`
          }
          className="absolute inset-0 size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-600"
        >
          {galleryUrls.map((url, index) => (
            <img
              key={`${url}-${index}`}
              src={resolveGallerySrc(url)}
              alt={index === safeImageIndex ? event.title : ''}
              onError={() =>
                setFailedGalleryUrls((prev) => (prev.includes(url) ? prev : [...prev, url]))
              }
              className={`absolute inset-0 size-full rounded-2xl object-cover transition-opacity duration-500 motion-reduce:transition-none ${
                index === safeImageIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </button>

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onMouseEnter={() => setIsControlHovered(true)}
              onMouseLeave={() => setIsControlHovered(false)}
              onClick={(e) => {
                e.stopPropagation()
                setActiveImageIndex((prev) => (prev - 1 + galleryUrls.length) % galleryUrls.length)
              }}
              aria-label="Previous image"
              className="absolute top-1/2 left-3 z-10 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#3b3746] shadow-md transition-all hover:scale-105 hover:bg-white sm:opacity-0 sm:group-hover/hero:opacity-100 focus-visible:opacity-100"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onMouseEnter={() => setIsControlHovered(true)}
              onMouseLeave={() => setIsControlHovered(false)}
              onClick={(e) => {
                e.stopPropagation()
                setActiveImageIndex((prev) => (prev + 1) % galleryUrls.length)
              }}
              aria-label="Next image"
              className="absolute top-1/2 right-3 z-10 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#3b3746] shadow-md transition-all hover:scale-105 hover:bg-white sm:opacity-0 sm:group-hover/hero:opacity-100 focus-visible:opacity-100"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>

            <div
              onMouseEnter={() => setIsControlHovered(true)}
              onMouseLeave={() => setIsControlHovered(false)}
              className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5"
            >
              {galleryUrls.map((url, index) => (
                <button
                  key={`dot-${url}-${index}`}
                  type="button"
                  onMouseEnter={() => setActiveImageIndex(index)}
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveImageIndex(index)
                  }}
                  aria-label={`Show image ${index + 1}`}
                  aria-current={index === safeImageIndex}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                    index === safeImageIndex
                      ? 'w-5 bg-white shadow-xs'
                      : 'w-1.5 bg-white/60 hover:bg-white/90'
                  }`}
                />
              ))}
            </div>

            <span className="pointer-events-none absolute right-3 bottom-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-xs">
              <Images size={13} aria-hidden="true" />
              {safeImageIndex + 1}/{galleryUrls.length}
            </span>
          </>
        )}

        <span
          className="pointer-events-none absolute top-3 left-3 rounded-full
          bg-white px-4 py-2 text-sm capitalize"
        >
          {event.category}
        </span>

        <div
          className="pointer-events-none absolute top-3 right-3 flex items-center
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
        <button
          type="button"
          onClick={() => setIsCreatorProfileOpen(true)}
          aria-label={`View ${event.creator.display_name}'s profile`}
          className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl p-1 -m-1 text-left transition-colors hover:bg-[#FAF9FD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
        >
          <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
            {showCreatorAvatar ? (
              <img
                src={resolvedCreatorAvatar}
                alt={event.creator.display_name}
                onError={() => setFailedAvatarSrc(resolvedCreatorAvatar ?? null)}
                className="size-12 shrink-0 rounded-full object-cover sm:size-16"
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ac-background sm:size-16">
                <UserRound size={24} className="text-[#81719F]" />
              </div>
            )}

            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Eye size={18} />
            </span>
          </div>

          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-2">
              <span className="truncate text-lg font-semibold text-[#222222] transition-colors group-hover:text-[#584189]">
                {event.creator.display_name}
              </span>
              <span className="hidden shrink-0 rounded-full bg-[#f0ebfb] px-2 py-0.5 text-[11px] font-medium text-[#6e67c5] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                View profile
              </span>
            </div>

            <span className="text-sm text-[#22222280]">Event creator</span>
          </div>
        </button>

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

        {lifecycleStatus === 'upcoming' && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadEventIcs(event)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#dfd8f0] bg-[#f5f3fc] px-3.5 py-1.5 text-xs font-medium text-[#442477] transition-colors hover:bg-[#e8e3f5]"
            >
              <CalendarPlus size={14} aria-hidden="true" />
              Add to calendar (.ics)
            </button>
            <a
              href={buildGoogleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8f0] bg-[#f5f3fc] px-3.5 py-1.5 text-xs font-medium text-[#442477] transition-colors hover:bg-[#e8e3f5]"
            >
              <ExternalLink size={13} aria-hidden="true" />
              Google Calendar
            </a>
          </div>
        )}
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
      {isCreatorProfileOpen && (
        <UserProfileModal
          key={event.creator.id}
          user={{
            ...event.creator,
            roleLabel: 'Creator',
          }}
          onClose={() => setIsCreatorProfileOpen(false)}
        />
      )}

      <EventImagesModal
        isOpen={isGalleryOpen}
        title={event.title}
        images={galleryUrls}
        fallbackImage={fallbackCoverSrc}
        initialIndex={safeImageIndex}
        onClose={() => setIsGalleryOpen(false)}
      />
    </div>
  )
}
