import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Images,
  MapPin,
  Sparkles,
  UsersRound,
  XCircle,
} from 'lucide-react'
import { toggleSavedEvent } from '../api/features.api'
import { useState, type MouseEvent, type ReactNode } from 'react'
import type { Event } from '../types/event.types'
import { Link, useNavigate } from 'react-router'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import {
  getEventFallbackImage,
  getEventGalleryUrls,
  useHoverSlideshow,
} from '../utils/eventImages'
import EventImagesModal from './EventImagesModal'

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
  const navigate = useNavigate()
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

  const statusConfig: Record<
    string,
    { classes: string; icon: typeof CheckCircle2 }
  > = {
    Joined: {
      classes: 'border-emerald-300 bg-emerald-50 text-emerald-800',
      icon: CheckCircle2,
    },
    'Request pending': {
      classes: 'border-amber-300 bg-amber-50 text-amber-800',
      icon: Clock,
    },
    'Request declined': {
      classes: 'border-rose-300 bg-rose-50 text-rose-700',
      icon: XCircle,
    },
    'Event full': {
      classes: 'border-zinc-300 bg-zinc-100 text-zinc-700',
      icon: UsersRound,
    },
    'Your event': {
      classes: 'border-[#cfc2ee] bg-[#f2edfc] text-[#4b3280]',
      icon: Sparkles,
    },
  }

  const activeStatus = joinStatus ? statusConfig[joinStatus] : undefined
  const StatusIcon = activeStatus?.icon

  const fallbackImage = getEventFallbackImage(event.category)
  const galleryUrls = getEventGalleryUrls(event)
  const hasMultipleImages = galleryUrls.length > 1

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [isImageHovered, setIsImageHovered] = useState(false)
  const [isControlHovered, setIsControlHovered] = useState(false)
  const [isGalleryOpen, setIsGalleryOpen] = useState(false)
  const [failedGalleryUrls, setFailedGalleryUrls] = useState<string[]>([])
  const [isSaved, setIsSaved] = useState(Boolean(event.is_saved))
  const [isSaving, setIsSaving] = useState(false)

  async function handleToggleSave(e: MouseEvent<HTMLButtonElement>) {
    e.stopPropagation()
    if (isSaving) return
    setIsSaving(true)
    const nextOptimistic = !isSaved
    setIsSaved(nextOptimistic)
    try {
      const confirmed = await toggleSavedEvent(event.id)
      setIsSaved(confirmed)
    } catch {
      setIsSaved(!nextOptimistic)
    } finally {
      setIsSaving(false)
    }
  }

  const safeImageIndex = activeImageIndex < galleryUrls.length ? activeImageIndex : 0

  useHoverSlideshow(
    galleryUrls.length,
    isImageHovered && !isControlHovered && !isGalleryOpen,
    () => setActiveImageIndex((prev) => (prev + 1) % galleryUrls.length),
    700,
    2200,
  )

  function resolveGallerySrc(url: string) {
    return failedGalleryUrls.includes(url) ? fallbackImage : url
  }

  function handleCardClick(e: MouseEvent<HTMLElement>) {
    if (e.target instanceof Element && e.target.closest('a, button')) {
      return
    }
    navigate(`/events/${event.id}`)
  }

  return (
    <>
    <article
      onClick={handleCardClick}
      className="
    relative flex w-full min-w-0 cursor-pointer flex-col
    rounded-3xl border border-white/95
    bg-white/95 p-1.5 text-zinc-900 ring-1 ring-[#e6dff5]/75
    shadow-[0_6px_24px_rgba(53,38,91,0.08)] backdrop-blur-sm
    transition-all duration-300 ease-out
    hover:z-10 hover:-translate-y-1
    hover:border-[#cfc2f0] hover:ring-2 hover:ring-[#b7a5e4]/55
    hover:shadow-[0_18px_40px_rgba(128,104,205,0.22),0_0_24px_rgba(183,165,228,0.28)]
    motion-reduce:transition-none
    motion-reduce:hover:translate-y-0
  "
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setIsImageHovered(true)}
        onMouseLeave={() => {
          setIsImageHovered(false)
          setIsControlHovered(false)
          setActiveImageIndex(0)
        }}
        className="group/media relative aspect-[2.17/1] min-h-28 max-h-64 overflow-hidden rounded-[1.2rem] bg-linear-to-br from-[#eee8fa] via-[#ded6f2] to-[#d0daf7]"
      >
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setIsGalleryOpen(true)
          }}
          aria-label={
            hasMultipleImages
              ? `View all ${galleryUrls.length} photos for ${event.title}`
              : `View photo for ${event.title}`
          }
          className="absolute inset-0 size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-600"
        >
          {galleryUrls.map((url, index) => (
            <img
              key={`${url}-${index}`}
              src={resolveGallerySrc(url)}
              alt=""
              loading="lazy"
              onError={() =>
                setFailedGalleryUrls((prev) => (prev.includes(url) ? prev : [...prev, url]))
              }
              className={`absolute inset-0 size-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${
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
              className="absolute top-1/2 left-2 z-10 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#3b3746] opacity-0 shadow-sm transition-all hover:bg-white group-hover/media:opacity-100 focus-visible:opacity-100"
            >
              <ChevronLeft size={15} aria-hidden="true" />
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
              className="absolute top-1/2 right-2 z-10 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#3b3746] opacity-0 shadow-sm transition-all hover:bg-white group-hover/media:opacity-100 focus-visible:opacity-100"
            >
              <ChevronRight size={15} aria-hidden="true" />
            </button>

            <div
              onMouseEnter={() => setIsControlHovered(true)}
              onMouseLeave={() => setIsControlHovered(false)}
              className="absolute inset-x-0 bottom-2.5 z-10 flex items-center justify-center gap-1.5"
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
                      ? 'w-4 bg-white shadow-xs'
                      : 'w-1.5 bg-white/60 hover:bg-white/90'
                  }`}
                />
              ))}
            </div>

            <span className="pointer-events-none absolute right-2.5 bottom-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur-xs">
              <Images size={12} aria-hidden="true" />
              {safeImageIndex + 1}/{galleryUrls.length}
            </span>
          </>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-1.5 text-sm leading-tight">
          <span className="max-w-full rounded-full bg-white px-3.5 py-1.5 wrap-break-word capitalize shadow-xs">
            {event.category}
          </span>
          <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1.5 font-medium tabular-nums shadow-xs">
            {event.preview_members && event.preview_members.length > 0 ? (
              <span aria-hidden="true" className="flex -space-x-2.5">
                {event.preview_members.slice(0, 2).map((member) => {
                  const memberName = member.display_name || member.username
                  const memberInitials = memberName
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join('')
                  return (
                    <CardImage
                      key={`${member.id}-${member.avatar_url ?? ''}`}
                      src={resolveImageUrl(member.avatar_url) ?? null}
                      className="size-7 shrink-0 rounded-full border-2 border-white object-cover sm:size-8"
                      fallback={
                        <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-white bg-violet-100 text-[11px] font-semibold text-violet-800 uppercase sm:size-8">
                          {memberInitials}
                        </span>
                      }
                    />
                  )
                })}
              </span>
            ) : (
              <UsersRound aria-hidden="true" className="ml-1 size-4" />
            )}
            <span aria-hidden="true" className="py-0.5 text-sm">
              {event.accepted_count}/{event.needed_people}
            </span>
            <span className="sr-only">
              {event.accepted_count} of {event.needed_people} spots filled
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleSave}
          disabled={isSaving}
          aria-label={isSaved ? 'Remove bookmark' : 'Save event'}
          aria-pressed={isSaved}
          className={`pointer-events-auto absolute bottom-2.5 left-2.5 z-10 grid size-8 cursor-pointer place-items-center rounded-full shadow-xs backdrop-blur-xs transition-all hover:scale-105 ${
            isSaved
              ? 'bg-[#7c69c9] text-white'
              : 'bg-white/90 text-[#4c4560] hover:bg-white'
          }`}
        >
          <Bookmark size={14} className={isSaved ? 'fill-current' : ''} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 flex-col px-3.5 pt-2.5 pb-3">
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
          className="mt-1 mb-1 max-w-[40ch] truncate text-lg leading-tight wrap-break-word sm:text-xl"
        >
          <Link
            to={`/events/${event.id}`}
            className="transition-colors hover:text-[#584189] focus-visible:underline focus-visible:outline-none"
          >
            {event.title}
          </Link>
        </h2>

        {event.friends_attending_count && event.friends_attending_count > 0 ? (
          <p className="mb-1 inline-flex w-fit items-center gap-1 rounded-full bg-[#efeaf9] px-2.5 py-0.5 text-[11px] font-medium text-[#584189]">
            <UsersRound size={12} aria-hidden="true" />
            {event.friends_attending_count}{' '}
            {event.friends_attending_count === 1 ? 'friend' : 'friends'} going
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2">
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
                className="max-w-[18ch] truncate text-sm font-medium wrap-break-word"
              >
                {organizer}
              </p>
              <p className="text-xs text-zinc-600">Organizer</p>
            </div>
          </div>

          <div className="flex items-center gap-x-2.5 gap-y-1">
            {joinStatus ? (
              <span
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium ${
                  activeStatus?.classes ?? 'border-[#cfc2ee] bg-[#f2edfc] text-[#4b3280]'
                }`}
              >
                {StatusIcon && <StatusIcon className="size-4 shrink-0" aria-hidden="true" />}
                {joinStatus}
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onJoin(event)
                }}
                disabled={joinDisabled || isJoining}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#a994e3] bg-gradient-to-r from-[#dfd3f8] to-[#cfbff3] px-4 py-2 text-sm font-medium text-[#3b216f] shadow-xs transition-all hover:from-[#d2c2f5] hover:to-[#c1adef] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-default disabled:opacity-65"
              >
                {isJoining ? 'Sending request…' : 'Join Event'}
              </button>
            )}
          </div>
        </div>
        {joinError && (
          <p role="alert" className="mt-2 text-xs font-medium text-ac-danger">
            {joinError}
          </p>
        )}
      </div>
    </article>

    <EventImagesModal
      isOpen={isGalleryOpen}
      title={event.title}
      images={galleryUrls}
      fallbackImage={fallbackImage}
      initialIndex={safeImageIndex}
      onClose={() => setIsGalleryOpen(false)}
    />
    </>
  )
}
