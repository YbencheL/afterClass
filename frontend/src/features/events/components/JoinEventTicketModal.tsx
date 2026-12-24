import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDays,
  CalendarPlus,
  CheckSquare,
  ExternalLink,
  MapPin,
  Scissors,
  UsersRound,
  X,
} from 'lucide-react'
import { buildGoogleCalendarUrl, downloadEventIcs } from '../utils/calendarExport'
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
const CUT_FINISH_MIN_MS = 380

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
  const isMountedRef = useRef(true)
  const finishTimerRef = useRef<number | null>(null)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current)
      }
    }
  }, [])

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
    const startedAt = Date.now()

    try {
      await onConfirmJoin(event)
      const remaining = CUT_FINISH_MIN_MS - (Date.now() - startedAt)
      if (remaining > 0) {
        await new Promise<void>((resolve) => {
          finishTimerRef.current = window.setTimeout(() => {
            finishTimerRef.current = null
            resolve()
          }, remaining)
        })
      }
      if (!isMountedRef.current) return
      setSent(true)
    } catch (err) {
      if (!isMountedRef.current) return
      hasTriggeredRef.current = false
      setDragRatio(0)
      currentRatioRef.current = 0
      setSubmitError(err instanceof Error ? err.message : 'Failed to send your request.')
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false)
        setIsDragging(false)
      }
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

  const cutProgress = sent ? 1 : dragRatio
  const cutPercent = Math.round(cutProgress * 1000) / 10
  const isDetached = isSubmitting || sent
  const isCutting = cutProgress > 0 && cutProgress < 1

  const stubTranslateY = sent
    ? 20
    : isSubmitting
      ? 24
      : cutProgress * 4 + cutProgress * cutProgress * 11
  const stubRotate = sent ? 0 : isSubmitting ? -1.5 : -cutProgress * 4.4
  const scissorTilt =
    isDragging && isCutting ? Math.sin(cutProgress * Math.PI * 10) * 10 : 0
  const springTiming = isDragging ? undefined : 'cubic-bezier(0.22, 1, 0.36, 1)'

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ac-overlay p-3 backdrop-blur-md sm:p-6"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-ticket-title"
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto w-full max-w-[420px] pb-6"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close join request modal"
          className="mb-3 ml-auto grid size-9 cursor-pointer place-items-center rounded-full border-2 border-white/90 bg-black/25 text-white transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-50 sm:absolute sm:top-0 sm:-left-12 sm:mb-0"
        >
          <X size={20} strokeWidth={2.5} aria-hidden="true" />
        </button>

        {/* Top Event Card */}
        <div
          style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
          className={`relative z-10 rounded-3xl border border-ac-border bg-ac-surface-elevated p-3.5 shadow-[0_24px_55px_rgba(0,0,0,0.28)] transition-transform duration-350 motion-reduce:transition-none ${
            isDetached ? '-translate-y-1' : 'translate-y-0'
          }`}
        >
          <div className="relative aspect-[2.15/1] w-full overflow-hidden rounded-2xl bg-ac-secondary">
            <img
              src={coverSrc}
              alt={event.title}
              onError={() => setCoverFailed(true)}
              className="size-full object-cover"
            />
            <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="rounded-full bg-ac-surface-elevated/95 px-3 py-1 font-medium text-ac-text-strong capitalize shadow-sm backdrop-blur-xs">
                {event.category}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-ac-surface-elevated/95 py-1 pr-3 pl-1.5 font-medium text-ac-text-strong tabular-nums shadow-sm backdrop-blur-xs">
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
                          className="size-6 shrink-0 rounded-full border-2 border-ac-surface-elevated object-cover"
                        />
                      ) : (
                        <span
                          key={member.id}
                          className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-ac-surface-elevated bg-ac-secondary text-[10px] font-semibold text-ac-text-strong uppercase"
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
              className="mt-1.5 text-xl leading-snug font-medium text-ac-text-strong"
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
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-ac-secondary text-xs font-medium text-ac-text-strong uppercase"
                >
                  {initials}
                </span>
              )}
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-medium text-ac-text-strong">{organizer}</p>
                <p className="text-xs text-ac-muted">Organizer</p>
              </div>
            </div>

            <div className="my-3 border-t border-ac-border" />

            <div>
              <h3 className="text-sm font-medium text-ac-text-strong">Description</h3>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-ac-muted">
                {event.description?.trim() || 'No description provided for this event.'}
              </p>
            </div>
          </div>

          {/* Perforation seam line along bottom edge of top card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 h-0.5"
          >
            <div className="absolute inset-0 border-t-2 border-dashed border-ac-primary/50" />
            <div
              style={{
                left: `${cutPercent}%`,
                transitionTimingFunction: springTiming,
              }}
              className={`absolute inset-y-0 right-0 border-t-2 border-dashed border-ac-primary-strong ${
                isDragging ? '' : 'transition-[left] duration-350 motion-reduce:transition-none'
              }`}
            />
            {isCutting && (
              <span
                style={{ left: `${cutPercent}%` }}
                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ac-primary-strong ring-4 ring-ac-primary/45"
              />
            )}
          </div>
        </div>

        {/* Bottom Ticket Summary Stub */}
        <div
          style={{
            transformOrigin: '100% 0%',
            transform: `translateY(${stubTranslateY.toFixed(2)}px) rotate(${stubRotate.toFixed(2)}deg)`,
            transitionTimingFunction: springTiming,
          }}
          className={`relative z-0 mx-4 -mt-2 rounded-b-3xl border-2 border-t-0 border-ac-primary bg-ac-secondary px-4 pt-5 pb-4 will-change-transform ${
            isDetached
              ? 'shadow-[0_24px_48px_rgba(0,0,0,0.3)]'
              : 'shadow-[0_18px_40px_rgba(0,0,0,0.24)]'
          } ${
            isDragging
              ? ''
              : 'transition-[transform,box-shadow] duration-350 motion-reduce:transform-none motion-reduce:transition-none'
          }`}
        >
          {/* Serrated top cut edge revealed as the stub separates */}
          <div
            aria-hidden="true"
            style={{
              backgroundImage:
                'linear-gradient(-45deg, var(--color-ac-secondary) 6px, transparent 0), linear-gradient(45deg, var(--color-ac-secondary) 6px, transparent 0)',
              backgroundRepeat: 'repeat-x',
              backgroundSize: '14px 8px',
            }}
            className="pointer-events-none absolute -top-[7px] -right-[2px] -left-[2px] h-2"
          />

          {/* Ticket side notches */}
          <span
            aria-hidden="true"
            className="absolute top-1/2 -left-2.5 size-4 -translate-y-1/2 rounded-full border-r-2 border-ac-primary bg-ac-overlay"
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 -right-2.5 size-4 -translate-y-1/2 rounded-full border-l-2 border-ac-primary bg-ac-overlay"
          />

          <p className="text-center text-xs font-medium tracking-wide text-ac-text-strong">
            Ticket summary
          </p>

          {/* Pre-cut content (fades and folds away cleanly after cutting) */}
          <div
            aria-hidden={sent}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
              sent ? 'pointer-events-none grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
            }`}
          >
            <div className="overflow-hidden">
              <div className="my-2.5 border-t border-dashed border-ac-primary" />

              <div className="flex items-center gap-3">
                <img
                  src={coverSrc}
                  alt=""
                  className="h-14 w-24 shrink-0 rounded-lg object-cover shadow-xs"
                />
                <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                  <p className="truncate font-medium text-ac-text-strong">{event.title}</p>
                  <p className="flex items-center gap-1 truncate text-ac-muted">
                    <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{formattedSchedule}</span>
                  </p>
                  <p className="flex items-center gap-1 truncate text-ac-muted">
                    <MapPin className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{event.place}</span>
                  </p>
                </div>
              </div>

              <div className="my-2.5 border-t border-dashed border-ac-primary" />

              {submitError && (
                <Alert variant="error" className="mb-2.5 py-2 text-xs">
                  {submitError}
                </Alert>
              )}

              {/* Slide-to-confirm control */}
              <div
                ref={trackRef}
                className="relative h-12 w-full overflow-hidden rounded-2xl border border-ac-primary bg-ac-surface-elevated p-1 select-none shadow-inner"
              >
                <div
                  aria-hidden="true"
                  style={{
                    width:
                      dragRatio > 0
                        ? `${Math.round(HANDLE_WIDTH / 2 + dragRatio * maxTravel)}px`
                        : '0px',
                    transitionTimingFunction: springTiming,
                  }}
                  className={`pointer-events-none absolute inset-y-0 left-0 bg-ac-secondary ${
                    isDragging ? '' : 'transition-[width] duration-300 motion-reduce:transition-none'
                  }`}
                />

                <span
                  style={{ opacity: Math.max(0, 1 - dragRatio * 1.4) }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-xs font-medium text-ac-muted sm:text-sm"
                >
                  {isSubmitting ? 'Sending request…' : 'Slide to send your request'}
                </span>

                <div
                  role="slider"
                  tabIndex={isSubmitting || sent ? -1 : 0}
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
                    transitionTimingFunction: springTiming,
                  }}
                  className={`relative z-10 flex h-full cursor-grab items-center justify-center rounded-xl bg-ac-primary-strong text-ac-on-primary shadow-sm hover:bg-ac-primary-strong-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong active:cursor-grabbing touch-none ${
                    isDragging
                      ? ''
                      : 'transition-transform duration-300 motion-reduce:transition-none'
                  }`}
                >
                  {isSubmitting ? (
                    <LoadingSpinner size={18} />
                  ) : (
                    <Scissors
                      size={18}
                      aria-hidden="true"
                      style={{
                        transform: `rotate(${scissorTilt.toFixed(1)}deg) scale(${isDragging ? 1.08 : 1})`,
                      }}
                      className="transition-transform duration-150 motion-reduce:transform-none"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Post-cut confirmation banner */}
          <div
            aria-hidden={!sent}
            className={`grid transition-[grid-template-rows,opacity,transform] duration-350 ease-out motion-reduce:transition-none ${
              sent
                ? 'grid-rows-[1fr] translate-y-0 opacity-100 delay-75'
                : 'pointer-events-none grid-rows-[0fr] translate-y-1.5 opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="my-2.5 border-t border-dashed border-ac-primary" />
              <div
                role={sent ? 'status' : undefined}
                className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-300/80 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
              >
                <CheckSquare size={18} className="shrink-0 text-ac-success" aria-hidden="true" />
                <span>Request sent successfully</span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadEventIcs(event)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ac-primary bg-ac-surface-elevated px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-hover"
                >
                  <CalendarPlus size={14} aria-hidden="true" />
                  Download .ics
                </button>
                <a
                  href={buildGoogleCalendarUrl(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ac-primary bg-ac-surface-elevated px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-hover"
                >
                  <ExternalLink size={13} aria-hidden="true" />
                  Google Calendar
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
