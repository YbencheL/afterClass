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
    upcoming:
      'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-900/60 dark:text-indigo-200',
    ongoing:
      'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900/60 dark:text-emerald-200',
    completed: 'bg-ac-surface border-ac-border-strong text-ac-muted',
    cancelled:
      'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-900/60 dark:text-rose-200',
    pending:
      'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-900/60 dark:text-amber-200',
    accepted:
      'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900/60 dark:text-emerald-200',
    rejected:
      'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/50 dark:border-rose-900/60 dark:text-rose-200',
    withdrawn:
      'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-950/50 dark:border-indigo-900/60 dark:text-indigo-200',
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
  border border-ac-border bg-ac-surface-elevated p-2 xl:min-h-0 xl:overflow-y-auto"
    >
      <div
        onMouseEnter={() => setIsImageHovered(true)}
        onMouseLeave={() => {
          setIsImageHovered(false)
          setIsControlHovered(false)
          setActiveImageIndex(0)
        }}
        className="group/hero relative shrink-0 aspect-video w-full overflow-hidden rounded-2xl bg-ac-secondary"
      >
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          aria-label={
            hasMultipleImages
              ? `Open gallery (${galleryUrls.length} photos) for ${event.title}`
              : `Open photo for ${event.title}`
          }
          className="absolute inset-0 size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ac-primary-strong"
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
              className="absolute top-1/2 left-3 z-10 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-md transition-all hover:scale-105 hover:bg-ac-surface-elevated sm:opacity-0 sm:group-hover/hero:opacity-100 focus-visible:opacity-100"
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
              className="absolute top-1/2 right-3 z-10 grid size-9 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-md transition-all hover:scale-105 hover:bg-ac-surface-elevated sm:opacity-0 sm:group-hover/hero:opacity-100 focus-visible:opacity-100"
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
          bg-ac-surface-elevated/95 px-4 py-2 text-sm text-ac-text-strong capitalize backdrop-blur-xs"
        >
          {event.category}
        </span>

        <div
          className="pointer-events-none absolute top-3 right-3 flex items-center
          gap-2 rounded-full bg-ac-surface-elevated/95 px-3 py-2 text-sm text-ac-text-strong backdrop-blur-xs"
        >
          <Users size={16} />
          {event.accepted_count}/{event.needed_people}
        </div>
      </div>
      <div
        className="flex flex-wrap items-center justify-between
        gap-2 px-2 text-sm text-ac-muted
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
        text-ac-text-strong sm:text-3xl xl:text-4xl"
      >
        {event.title}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-ac-text">
        <button
          type="button"
          onClick={() => setIsCreatorProfileOpen(true)}
          aria-label={`View ${event.creator.display_name}'s profile`}
          className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl p-1 -m-1 text-left transition-colors hover:bg-ac-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
        >
          <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
            {showCreatorAvatar ? (
              <img
                src={resolvedCreatorAvatar}
                alt={event.creator.display_name}
                onError={() => setFailedAvatarSrc(resolvedCreatorAvatar ?? null)}
                className="size-12 shrink-0 rounded-full object-cover sm:size-16"
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ac-secondary sm:size-16">
                <UserRound size={24} className="text-ac-primary-strong" />
              </div>
            )}

            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Eye size={18} />
            </span>
          </div>

          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-2">
              <span className="truncate text-lg font-semibold text-ac-text-strong transition-colors group-hover:text-ac-primary-strong">
                {event.creator.display_name}
              </span>
              <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                View profile
              </span>
            </div>

            <span className="text-sm text-ac-muted">Event creator</span>
          </div>
        </button>

        {/* Event status */}
        {/* Event status */}
        {/* Event and participation statuses */}
        <div
          className="flex w-full min-w-0 flex-col items-stretch gap-2
          rounded-3xl border border-ac-border bg-ac-surface
          px-3 py-3 sm:w-auto sm:px-6 sm:items-end"
        >
          {/* Event lifecycle */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
            <span className="text-sm sm:text-lg text-ac-muted">Event status</span>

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
              <span className="text-sm sm:text-lg text-ac-muted">Participation</span>

              <span
                className={`rounded-full border px-3 py-1.5 text-sm sm:px-5 sm:text-lg font-medium capitalize
            ${statusStyles[applicationStatus]}`}
              >
                {applicationStatus === 'withdrawn' ? 'Left' : applicationStatus}
              </span>
            </div>
          )}

          {areApplicationsClosed && lifecycleStatus === 'upcoming' && (
            <span className="text-sm text-ac-muted">Applications closed</span>
          )}
        </div>
      </div>
      <div className="mx-2 border-t border-ac-border" />
      <div className="flex flex-col gap-2 px-2 pb-3">
        <h3 className="text-2xl text-ac-text-strong">Description</h3>

        <p className="whitespace-pre-wrap wrap-break-word text-ac-text">
          {event.description || 'No description provided.'}
        </p>

        {lifecycleStatus === 'upcoming' && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadEventIcs(event)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-secondary px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
            >
              <CalendarPlus size={14} aria-hidden="true" />
              Add to calendar (.ics)
            </button>
            <a
              href={buildGoogleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-secondary px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
            >
              <ExternalLink size={13} aria-hidden="true" />
              Google Calendar
            </a>
          </div>
        )}
      </div>
      {lifecycleStatus === 'completed' && now >= new Date(event.ends_at).getTime() && (
        <>
          <div className="mx-2 border-t border-ac-border" />

          <div className="mx-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ac-border bg-ac-surface px-4 py-3">
            <div className="flex items-center gap-2 text-sm text-ac-text">
              <Camera size={18} className="text-ac-primary-strong" aria-hidden="true" />
              <span>Share photos, hearts &amp; comments from this event</span>
            </div>
            <Link
              to="/memories"
              className="rounded-full bg-ac-secondary px-4 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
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
