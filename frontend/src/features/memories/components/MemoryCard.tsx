import { useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  MapPin,
  MessageCircle,
  Star,
} from 'lucide-react'
import type { MemoryEvent } from '../types/memory.types'
import { categoryImages } from '../../events/utils/categoryImages'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import { useHoverSlideshow } from '../../events/utils/eventImages'

type MemoryCardProps = {
  memory: MemoryEvent
  isTogglingHeart?: boolean
  onToggleHeart: (memory: MemoryEvent) => void
  onOpenModal: (
    memory: MemoryEvent,
    initialFocus?: 'photos' | 'rate' | 'comments',
    initialPhotoId?: string,
  ) => void
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
}

export default function MemoryCard({
  memory,
  isTogglingHeart = false,
  onToggleHeart,
  onOpenModal,
}: MemoryCardProps) {
  const [coverFailed, setCoverFailed] = useState(false)
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const [isGalleryHovered, setIsGalleryHovered] = useState(false)
  const [isControlHovered, setIsControlHovered] = useState(false)

  const coverSrc =
    !coverFailed && memory.cover_image_url
      ? resolveImageUrl(memory.cover_image_url)
      : (categoryImages[memory.category] ?? categoryImages.other)

  const review = memory.featured_review
  const photos = memory.photos
  const safePhotoIndex = photos.length > 0 ? activePhotoIndex % photos.length : 0
  const activePhoto = photos[safePhotoIndex]

  useHoverSlideshow(
    photos.length,
    isGalleryHovered && !isControlHovered,
    () => setActivePhotoIndex((prev) => (prev + 1) % photos.length),
    700,
    2200,
  )

  function stepPhoto(delta: number) {
    if (photos.length <= 1) return
    setActivePhotoIndex((prev) => (prev + delta + photos.length) % photos.length)
  }

  return (
    <article className="flex w-full min-w-0 flex-col rounded-3xl border border-ac-border bg-ac-surface-elevated p-2 text-ac-text shadow-[0_6px_24px_rgba(0,0,0,0.06)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-ac-border-strong hover:shadow-[0_20px_42px_rgba(0,0,0,0.14)]">
      {/* Cover image */}
      <button
        type="button"
        onClick={() => onOpenModal(memory, 'comments')}
        className="relative aspect-[2.15/1] w-full cursor-pointer overflow-hidden rounded-2xl bg-ac-secondary text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
      >
        <img
          src={coverSrc}
          alt={memory.title}
          loading="lazy"
          onError={() => setCoverFailed(true)}
          className="size-full object-cover transition-transform duration-300 hover:scale-[1.03]"
        />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2 text-xs">
          <span className="rounded-full bg-ac-surface-elevated/95 px-3 py-1 font-medium text-ac-text-strong capitalize shadow-xs backdrop-blur-xs">
            {memory.category}
          </span>
          <span className="rounded-full bg-ac-secondary/95 px-3 py-1 font-medium text-ac-text-strong shadow-xs backdrop-blur-xs">
            Ended
          </span>
        </div>
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col px-2.5 pt-3 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ac-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            <time dateTime={memory.ends_at}>{dateFormat.format(new Date(memory.ends_at))}</time>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{memory.place}</span>
          </span>
        </div>

        <h2 className="mt-1.5 truncate text-lg font-medium text-ac-text-strong sm:text-xl">
          <button
            type="button"
            onClick={() => onOpenModal(memory, 'comments')}
            className="max-w-full cursor-pointer truncate text-left transition-colors hover:text-ac-primary-strong"
          >
            {memory.title}
          </button>
        </h2>

        {/* Rating summary */}
        <div className="mt-1.5 flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900 tabular-nums dark:bg-amber-950/60 dark:text-amber-200">
            <Star size={12} fill="currentColor" aria-hidden="true" />
            {memory.average_rating !== null ? memory.average_rating.toFixed(1) : 'New'}
          </span>
          <span className="text-ac-muted">
            {memory.rating_count === 0
              ? 'No ratings yet'
              : `${memory.rating_count} ${memory.rating_count === 1 ? 'rating' : 'ratings'}`}
          </span>
        </div>

        {/* Featured review snippet */}
        <div className="mt-3 rounded-2xl border border-ac-border bg-ac-surface p-3">
          {review ? (
            <>
              <p className="line-clamp-2 text-xs leading-relaxed text-ac-text">
                {review.comment?.trim()
                  ? `“${review.comment.trim()}”`
                  : `Rated ${review.score}/5 stars.`}
              </p>
              <div className="mt-2 flex items-center gap-2">
                {review.rater.avatar_url ? (
                  <img
                    src={resolveImageUrl(review.rater.avatar_url)}
                    alt=""
                    className="size-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-ac-secondary text-[9px] font-semibold text-ac-text-strong uppercase">
                    {getInitials(review.rater.display_name || review.rater.username)}
                  </span>
                )}
                <p className="truncate text-[11px] font-medium text-ac-muted">
                  {review.rater.display_name} · Attendee review
                </p>
              </div>
            </>
          ) : (
            <p className="text-xs text-ac-muted">
              No attendee reviews yet.{' '}
              {memory.can_rate ? 'Share how it went!' : 'Ratings will appear here.'}
            </p>
          )}
        </div>

        {/* Community photos */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-ac-text">
              Community photos{memory.photo_count > 0 ? ` (${memory.photo_count})` : ''}
            </span>
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenModal(memory, 'photos', activePhoto?.id)}
                className="cursor-pointer text-[11px] font-medium text-ac-primary-strong hover:underline"
              >
                View gallery
              </button>
            )}
          </div>

          {activePhoto ? (
            <div
              className="space-y-2"
              onMouseEnter={() => setIsGalleryHovered(true)}
              onMouseLeave={() => {
                setIsGalleryHovered(false)
                setIsControlHovered(false)
                setActivePhotoIndex(0)
              }}
            >
              <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-ac-border bg-ac-secondary shadow-xs">
                <button
                  type="button"
                  onClick={() => onOpenModal(memory, 'photos', activePhoto.id)}
                  aria-label={`Open full view of photo ${safePhotoIndex + 1} of ${photos.length}`}
                  className="absolute inset-0 block size-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ac-primary-strong"
                >
                  {photos.map((photo, index) => (
                    <img
                      key={photo.id}
                      src={resolveImageUrl(photo.image_url)}
                      alt={
                        index === safePhotoIndex
                          ? photo.caption || `${memory.title} memory ${index + 1}`
                          : ''
                      }
                      loading="lazy"
                      className={`absolute inset-0 size-full object-cover transition-all duration-500 group-hover:scale-[1.03] motion-reduce:transition-none ${
                        index === safePhotoIndex ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  ))}
                </button>

                {/* Top bar: photo counter & expand icon */}
                <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-10 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur-xs">
                    {safePhotoIndex + 1} / {photos.length}
                  </span>
                  <span className="grid size-7 place-items-center rounded-full bg-black/50 text-white opacity-85 transition-opacity group-hover:opacity-100 backdrop-blur-xs">
                    <Expand size={13} aria-hidden="true" />
                  </span>
                </div>

                {/* Prev / Next arrows (revealed on hover on desktop, always visible on touch) */}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onMouseEnter={() => setIsControlHovered(true)}
                      onMouseLeave={() => setIsControlHovered(false)}
                      onClick={(e) => {
                        e.stopPropagation()
                        stepPhoto(-1)
                      }}
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-2 z-10 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-ac-surface-elevated sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => setIsControlHovered(true)}
                      onMouseLeave={() => setIsControlHovered(false)}
                      onClick={(e) => {
                        e.stopPropagation()
                        stepPhoto(1)
                      }}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-2 z-10 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-ac-surface-elevated/90 text-ac-text-strong shadow-md backdrop-blur-xs transition-all hover:scale-105 hover:bg-ac-surface-elevated sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <ChevronRight size={16} />
                    </button>

                    {/* Interactive dots (hover or click to jump) */}
                    <div
                      onMouseEnter={() => setIsControlHovered(true)}
                      onMouseLeave={() => setIsControlHovered(false)}
                      className="absolute inset-x-0 bottom-2 z-20 flex items-center justify-center gap-1.5"
                    >
                      {photos.map((photo, index) => (
                        <button
                          key={`dot-${photo.id}`}
                          type="button"
                          onMouseEnter={() => setActivePhotoIndex(index)}
                          onClick={(e) => {
                            e.stopPropagation()
                            setActivePhotoIndex(index)
                          }}
                          aria-label={`Show photo ${index + 1}`}
                          aria-current={index === safePhotoIndex}
                          className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                            index === safePhotoIndex
                              ? 'w-4 bg-white shadow-xs'
                              : 'w-1.5 bg-white/60 hover:bg-white/90'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Subtle caption bar */}
                {(activePhoto.caption || activePhoto.uploader.display_name) && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/75 via-black/35 to-transparent px-3 pt-6 pb-5 text-left text-white">
                    {activePhoto.caption && (
                      <p className="line-clamp-1 text-xs font-medium">{activePhoto.caption}</p>
                    )}
                    <p className="text-[10px] text-white/80">
                      Shared by {activePhoto.uploader.display_name}
                    </p>
                  </div>
                )}
              </div>

              {/* Thumbnail strip: hover or click to navigate instantly */}
              {photos.length > 1 && (
                <div
                  onMouseEnter={() => setIsControlHovered(true)}
                  onMouseLeave={() => setIsControlHovered(false)}
                  className="custom-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
                >
                  {photos.map((photo, index) => {
                    const isSelected = index === safePhotoIndex
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        onMouseEnter={() => setActivePhotoIndex(index)}
                        onClick={() => setActivePhotoIndex(index)}
                        aria-label={`Show photo ${index + 1}`}
                        className={`relative h-10 w-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all ${
                          isSelected
                            ? 'border-ac-primary-strong ring-2 ring-ac-primary'
                            : 'border-transparent opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={resolveImageUrl(photo.image_url)}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenModal(memory, memory.can_post_photos ? 'photos' : 'comments')}
              className="flex h-20 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-ac-border-strong bg-ac-surface/75 text-xs text-ac-muted transition-colors hover:border-ac-primary hover:bg-ac-surface"
            >
              <Camera size={15} aria-hidden="true" />
              <span>
                {memory.can_post_photos ? 'Share the first memory photo' : 'No photos shared yet'}
              </span>
            </button>
          )}
        </div>

        {/* Social reactions + View event */}
        <div className="mt-3 flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isTogglingHeart}
              onClick={() => onToggleHeart(memory)}
              aria-pressed={memory.has_hearted}
              aria-label={memory.has_hearted ? 'Remove heart' : 'Heart this memory'}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
                memory.has_hearted
                  ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                  : 'border-ac-border bg-ac-surface text-ac-text hover:bg-ac-hover'
              }`}
            >
              <Heart
                size={14}
                fill={memory.has_hearted ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              <span className="tabular-nums">{memory.hearts_count}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal(memory, 'comments')}
              aria-label={`View comments (${memory.comments_count})`}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ac-border bg-ac-surface px-3 py-1.5 text-xs font-medium text-ac-text transition-colors hover:bg-ac-hover"
            >
              <MessageCircle size={14} aria-hidden="true" />
              <span className="tabular-nums">{memory.comments_count}</span>
            </button>
          </div>

          <Link
            to={`/events/${memory.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-secondary px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
          >
            <span>View event</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        {/* Attendee action bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ac-border pt-2.5 text-[11px] text-ac-muted">
          <span>
            {memory.viewer_attended
              ? 'You attended'
              : 'Only attendees can rate or post photos.'}
          </span>

          {memory.viewer_attended && (
            <div className="flex items-center gap-3">
              {memory.can_rate ? (
                <button
                  type="button"
                  onClick={() => onOpenModal(memory, 'rate')}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-ac-primary-strong hover:underline"
                >
                  <Star size={12} aria-hidden="true" />
                  Rate event
                </button>
              ) : memory.has_rated ? (
                <span className="inline-flex items-center gap-1 font-medium text-ac-success">
                  <Check size={12} aria-hidden="true" />
                  Rated
                </span>
              ) : null}

              {memory.can_post_photos && (
                <button
                  type="button"
                  onClick={() => onOpenModal(memory, 'photos')}
                  className="inline-flex cursor-pointer items-center gap-1 font-medium text-ac-primary-strong hover:underline"
                >
                  <Camera size={12} aria-hidden="true" />
                  Post photos
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
