import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDays,
  CheckSquare,
  MapPin,
  Scissors,
  UsersRound,
  X,
} from 'lucide-react'
import type { Event } from '../types/event.types'
import { categoryImages } from '../utils/categoryImages'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Alert from '../../../shared/ui/Alert'

type JoinEventTicketModalProps = {
  event: Event | null
  onClose: () => void
  onConfirmJoin: (event: Event) => Promise<void>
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

const HANDLE_WIDTH = 56
const TRACK_PADDING = 4
const CONFIRM_THRESHOLD = 0.78

export default function JoinEventTicketModal({
  event,
  onClose,
  onConfirmJoin,
}: JoinEventTicketModalProps) {
  if (!event) return null

  return (
    <JoinEventTicketContent
      key={event.id}
      event={event}
      onClose={onClose}
      onConfirmJoin={onConfirmJoin}
    />
  )
}

function JoinEventTicketContent({
  event,
  onClose,
  onConfirmJoin,
}: {
  event: Event
  onClose: () => void
  onConfirmJoin: (event: Event) => Promise<void>
}) {
  const [dragRatio, setDragRatio] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [coverFailed, setCoverFailed] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [maxTravel, setMaxTravel] = useState(280)

  const trackRef = useRef<HTMLDivElement>(null)
  const startClientXRef = useRef(0)
  const startRatioRef = useRef(0)
  const currentRatioRef = useRef(0)
  const hasTriggeredRef = useRef(false)

  useLayoutEffect(() => {
    const track = trackRef.current
    if (!track) return

    function updateMaxTravel() {
      if (!trackRef.current) return
      setMaxTravel(Math.max(1, trackRef.current.clientWidth - HANDLE_WIDTH - TRACK_PADDING * 2))
    }

    updateMaxTravel()
    const observer = new ResizeObserver(updateMaxTravel)
    observer.observe(track)
    return () => observer.disconnect()
  }, [sent])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSubmitting, onClose])

  async function triggerJoin() {
    if (hasTriggeredRef.current || isSubmitting || sent) return
    hasTriggeredRef.current = true
    setIsSubmitting(true)
    setSubmitError('')
    setDragRatio(1)
    currentRatioRef.current = 1

    try {
      await onConfirmJoin(event)
      setSent(true)
    } catch (err) {
      hasTriggeredRef.current = false
      setDragRatio(0)
      currentRatioRef.current = 0
      setSubmitError(err instanceof Error ? err.message : 'Failed to send your request.')
    } finally {
      setIsSubmitting(false)
      setIsDragging(false)
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (isSubmitting || sent) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    setSubmitError('')
    startClientXRef.current = e.clientX
    startRatioRef.current = currentRatioRef.current
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDragging || isSubmitting || sent) return
    const deltaX = e.clientX - startClientXRef.current
    const nextRatio = Math.min(1, Math.max(0, startRatioRef.current + deltaX / maxTravel))
    currentRatioRef.current = nextRatio
    setDragRatio(nextRatio)

    if (nextRatio >= 0.94) {
      void triggerJoin()
    }
  }

  function handlePointerEnd() {
    if (!isDragging || isSubmitting || sent) return
    setIsDragging(false)

    if (currentRatioRef.current >= CONFIRM_THRESHOLD) {
      void triggerJoin()
    } else {
      currentRatioRef.current = 0
      setDragRatio(0)
    }
  }

  const start = new Date(event.starts_at)
  const end = new Date(event.ends_at)
  const spansDays = start.toDateString() !== end.toDateString()
  const formattedSchedule = `${dateFormat.format(start)} | ${timeFormat.format(start)} – ${
    spansDays ? `${dateFormat.format(end)} | ` : ''
  }${timeFormat.format(end)}`

  const coverSrc =
    !coverFailed && event.cover_image_url
      ? resolveImageUrl(event.cover_image_url)
      : (categoryImages[event.category] ?? categoryImages.other)

  const organizer = event.creator.display_name || event.creator.username
  const initials = organizer
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#21202c]/35 p-3 backdrop-blur-md sm:p-6"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-ticket-title"
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-[420px]"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close join request modal"
          className="mb-3 ml-auto grid size-9 cursor-pointer place-items-center rounded-full border-2 border-white/90 bg-black/20 text-white transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50 sm:absolute sm:top-0 sm:-left-12 sm:mb-0"
        >
          <X size={20} strokeWidth={2.5} aria-hidden="true" />
        </button>

        {/* Top Event Card */}
        <div className="relative z-10 rounded-3xl bg-white p-3.5 shadow-[0_24px_55px_rgba(33,32,44,0.28)]">
          <div className="relative aspect-[2.15/1] w-full overflow-hidden rounded-2xl bg-[#ece7fa]">
            <img
              src={coverSrc}
              alt={event.title}
              onError={() => setCoverFailed(true)}
              className="size-full object-cover"
            />
            <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="rounded-full bg-white px-3 py-1 font-medium text-[#29282b] capitalize shadow-sm">
                {event.category}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1.5 font-medium text-[#29282b] tabular-nums shadow-sm">
                {event.preview_members && event.preview_members.length > 0 ? (
                  <span aria-hidden="true" className="flex -space-x-2">
                    {event.preview_members.slice(0, 2).map((member) => {
                      const memberName = member.display_name || member.username
                      const memberInitials = memberName
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join('')
                      return member.avatar_url ? (
                        <img
                          key={member.id}
                          src={resolveImageUrl(member.avatar_url)}
                          alt=""
                          className="size-6 shrink-0 rounded-full border-2 border-white object-cover"
                        />
                      ) : (
                        <span
                          key={member.id}
                          className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-white bg-violet-100 text-[10px] font-semibold text-violet-800 uppercase"
                        >
                          {memberInitials}
                        </span>
                      )
                    })}
                  </span>
                ) : (
                  <UsersRound className="ml-1 size-3.5" aria-hidden="true" />
                )}
                {event.accepted_count}/{event.needed_people}
              </span>
            </div>
          </div>

          <div className="mt-3 px-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ac-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                {formattedSchedule}
              </span>
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{event.place}</span>
              </span>
            </div>

            <h2
              id="join-ticket-title"
              className="mt-1.5 text-xl leading-snug font-medium text-[#222222]"
            >
              {event.title}
            </h2>

            <div className="mt-2.5 flex items-center gap-2.5">
              {event.creator.avatar_url && !avatarFailed ? (
                <img
                  src={resolveImageUrl(event.creator.avatar_url)}
                  alt={organizer}
                  onError={() => setAvatarFailed(true)}
                  className="size-9 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-medium text-violet-800 uppercase"
                >
                  {initials}
                </span>
              )}
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium text-[#222222]">{organizer}</p>
                <p className="text-xs text-ac-muted">Organizer</p>
              </div>
            </div>

            <div className="my-3 border-t border-[#ECE8F4]" />

            <div>
              <h3 className="text-sm font-medium text-[#222222]">Description</h3>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#5c5a66]">
                {event.description?.trim() || 'No description provided for this event.'}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Ticket Summary Stub */}
        <div className="relative mx-4 -mt-3 rounded-b-3xl border-2 border-t-0 border-[#b7a5e4] bg-[#eae4f8] px-4 pt-6 pb-4 shadow-[0_18px_40px_rgba(33,32,44,0.22)]">
          {/* Ticket side notches */}
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-2.5 size-4 -translate-y-1/2 rounded-full border-r-2 border-[#b7a5e4] bg-[#756e85]/45"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 -right-2.5 size-4 -translate-y-1/2 rounded-full border-l-2 border-[#b7a5e4] bg-[#756e85]/45"
          />

          <p className="text-center text-xs font-medium tracking-wide text-[#3b3746]">
            Ticket summary
          </p>

          {!sent ? (
            <>
              <div className="my-2.5 border-t border-dashed border-[#b7a5e4]" />

              <div className="flex items-center gap-3">
                <img
                  src={coverSrc}
                  alt=""
                  className="h-14 w-24 shrink-0 rounded-lg object-cover shadow-xs"
                />
                <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                  <p className="truncate font-medium text-[#222222]">{event.title}</p>
                  <p className="flex items-center gap-1 truncate text-[#5c5a66]">
                    <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formattedSchedule}</span>
                  </p>
                  <p className="flex items-center gap-1 truncate text-[#5c5a66]">
                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{event.place}</span>
                  </p>
                </div>
              </div>

              <div className="my-2.5 border-t border-dashed border-[#b7a5e4]" />

              {submitError && (
                <Alert variant="error" className="mb-2.5 py-2 text-xs">
                  {submitError}
                </Alert>
              )}

              {/* Slide-to-confirm control */}
              <div
                ref={trackRef}
                className="relative h-12 w-full overflow-hidden rounded-2xl border border-[#b7a5e4] bg-white p-1 select-none shadow-inner"
              >
                <div
                  aria-hidden="true"
                  style={{
                    width:
                      dragRatio > 0 ? `${Math.round(HANDLE_WIDTH / 2 + dragRatio * maxTravel)}px` : '0px',
                  }}
                  className={`pointer-events-none absolute inset-y-0 left-0 bg-[#ede7fb] ${
                    isDragging ? '' : 'transition-[width] duration-200 ease-out'
                  }`}
                />

                <span
                  style={{ opacity: Math.max(0, 1 - dragRatio * 1.4) }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-xs font-medium text-[#5c5a66] sm:text-sm"
                >
                  {isSubmitting ? 'Sending request…' : 'Slide to send your request'}
                </span>

                <div
                  role="slider"
                  tabIndex={isSubmitting ? -1 : 0}
                  aria-label="Slide to send your join request"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(dragRatio * 100)}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
                      e.preventDefault()
                      void triggerJoin()
                    }
                  }}
                  style={{
                    width: `${HANDLE_WIDTH}px`,
                    transform: `translateX(${dragRatio * maxTravel}px)`,
                  }}
                  className={`relative z-10 flex h-full cursor-grab items-center justify-center rounded-xl bg-[#908AE0] text-white shadow-sm hover:bg-[#7d76d6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 active:cursor-grabbing touch-none ${
                    isDragging ? '' : 'transition-transform duration-200 ease-out'
                  }`}
                >
                  {isSubmitting ? (
                    <LoadingSpinner size={18} />
                  ) : (
                    <Scissors size={18} aria-hidden="true" />
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="my-2.5 border-t border-dashed border-[#b7a5e4]" />
              <div
                role="status"
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#8fcba0] bg-[#dff4e4] px-4 py-3 text-sm font-medium text-[#1f3b26]"
              >
                <CheckSquare size={18} className="shrink-0 text-[#2b6f40]" aria-hidden="true" />
                <span>Request sent successfully</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
