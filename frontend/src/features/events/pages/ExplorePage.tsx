import { CalendarDays, CalendarX2, MapPin, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import { applyToEvent, getApplicationStatus, listEvents } from '../api/events.api'
import EventCard from '../components/EventCard'
import EventsPagination from '../components/EventsPagination'
import ExploreFilters, { type EventFilters } from '../components/ExploreFilters'
import JoinEventTicketModal from '../components/JoinEventTicketModal'
import type { ApplicationStatus, Event, EventsResponse } from '../types/event.types'

import '../../landing/landing.css'
import Alert from '../../../shared/ui/Alert'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import { useToast } from '../../../shared/ui/useToast'

const pageSize = 6
const defaultFilters: EventFilters = {
  category: '',
  place: '',
  date: 'any',
  sort: 'soonest',
  freeSpotsOnly: false,
  fitsSchedule: false,
}
const applicationLabels = {
  pending: 'Request pending',
  accepted: 'Joined',
  rejected: 'Request declined',
  withdrawn: undefined,
}
const gridClass = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:gap-7'

type ExploreQuery = { filters: EventFilters; page: number }
type ApplicationStatuses = Partial<Record<string, ApplicationStatus | null>>
type ExploreResult =
  | { query: ExploreQuery; data: EventsResponse['data']; statuses: ApplicationStatuses }
  | { query: ExploreQuery; error: string }

function getDateRange(date: EventFilters['date']) {
  if (date === 'any') return {}

  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + (date === 'today' ? 1 : 7))
  end.setMilliseconds(-1)

  return { from: start.toISOString(), to: end.toISOString() }
}

export default function ExplorePage() {
  const { user } = useAuth()
  const userId = user?.id
  const [query, setQuery] = useState<ExploreQuery>({ filters: defaultFilters, page: 1 })
  const [placeInput, setPlaceInput] = useState('')
  const [result, setResult] = useState<ExploreResult | null>(null)
  const [reload, setReload] = useState(0)
  const [joiningId, setJoiningId] = useState<string | null>(null)
  const [joinFeedback, setJoinFeedback] = useState<{ eventId: string; error: string } | null>(null)
  const [ticketEvent, setTicketEvent] = useState<Event | null>(null)
  const { showToast } = useToast()

  const currentResult = result?.query === query ? result : null
  const data = currentResult && 'data' in currentResult ? currentResult.data : null
  const { filters } = query
  const visibleEvents = data?.events ?? []
  const hasFilters = Boolean(
    filters.category ||
      filters.place ||
      filters.date !== 'any' ||
      filters.freeSpotsOnly ||
      filters.fitsSchedule,
  )

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const { filters, page } = query

    async function loadEvents() {
      try {
        const { data } = await listEvents(
          {
            page,
            limit: pageSize,
            category: filters.category,
            place: filters.place,
            sort: filters.sort,
            free_slots: filters.freeSpotsOnly ? 'true' : undefined,
            fits_schedule: filters.fitsSchedule ? 'true' : undefined,
            ...getDateRange(filters.date),
          },
          signal,
        )
        if (signal.aborted) return

        const lastPage = Math.max(1, data.totalPages)
        if (page > lastPage) {
          setQuery((current) => (current === query ? { ...current, page: lastPage } : current))
          return
        }

        // The list includes counts. The viewer's application status comes from event detail.
        const statuses: ApplicationStatuses = {}
        await Promise.all(
          data.events
            .filter((event) => event.creator.id !== userId)
            .map(async (event) => {
              try {
                statuses[event.id] = await getApplicationStatus(event.id, signal)
              } catch {
                // An individual detail failure should still leave the event list usable.
              }
            }),
        )

        if (!signal.aborted) {
          setResult((previous) => ({
            query,
            data,
            statuses: {
              ...(previous?.query === query && 'statuses' in previous ? previous.statuses : {}),
              ...statuses,
            },
          }))
        }
      } catch (error) {
        if (!signal.aborted) {
          setResult({
            query,
            error: error instanceof Error ? error.message : 'Failed to load events.',
          })
        }
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [query, reload, userId])

  useEffect(() => {
    const refresh = () => setReload((value) => value + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  function changeFilters(nextFilters: EventFilters) {
    setQuery({ filters: nextFilters, page: 1 })
    setJoinFeedback(null)
  }

  function handleJoin(event: Event) {
    if (joiningId || !userId) return
    if (event.creator.id === userId) return

    if (
      event.status !== 'open' ||
      event.free_slots <= 0 ||
      Date.parse(event.starts_at) <= Date.now()
    ) {
      setJoinFeedback({ eventId: event.id, error: 'Applications for this event are closed.' })
      setReload((value) => value + 1)
      return
    }

    setJoinFeedback(null)
    setTicketEvent(event)
  }

  async function handleConfirmTicketJoin(event: Event) {
    if (joiningId || !userId) return

    setJoiningId(event.id)
    try {
      const status = await applyToEvent(event.id)
      setResult((previous) =>
        previous && 'statuses' in previous
          ? { ...previous, statuses: { ...previous.statuses, [event.id]: status } }
          : previous,
      )
      showToast({ message: `Join request sent for "${event.title}".`, variant: 'success' })
    } finally {
      setJoiningId(null)
      setReload((value) => value + 1)
    }
  }

  return (
    <main className="mt-2 min-h-[calc(100dvh-6rem)] w-full px-2 pb-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-[2rem] border border-ac-border bg-ac-background pt-20">
        <div className="hero-rings" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-ac-background opacity-90"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 45% 45%, color-mix(in srgb, var(--color-ac-primary) 26%, transparent), transparent 55%), radial-gradient(ellipse at 0% 100%, color-mix(in srgb, var(--color-ac-success) 12%, transparent), transparent 55%), radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-ac-secondary) 65%, transparent), transparent 65%)',
          }}
        />
        <header className="shrink-0 border-b border-ac-border px-4 pt-6 pb-5 sm:px-7 sm:pt-2 lg:px-9">
          <div className="mx-auto w-full max-w-[1680px]">
            <ExploreFilters
              filters={filters}
              placeInput={placeInput}
              onPlaceInput={setPlaceInput}
              onChange={changeFilters}
              hasActiveFilters={hasFilters}
              onClearFilters={() => {
                setPlaceInput('')
                changeFilters({ ...defaultFilters, sort: filters.sort })
              }}
            />
          </div>
        </header>
        <section
          aria-label="Event results"
          className="mx-auto flex min-h-0 w-full max-w-[1680px] flex-1 flex-col gap-2 px-4 pt-2 pb-2 sm:px-7 lg:px-9"
        >
          {joinFeedback && !data?.events.some((event) => event.id === joinFeedback.eventId) && (
            <Alert variant="error" className="bg-ac-surface-elevated/90">
              {joinFeedback.error}
            </Alert>
          )}
          {!currentResult && (
            <>
              <p role="status" className="text-sm text-ac-muted">
                Loading events…
              </p>
              <div className={gridClass} aria-hidden="true">
                {Array.from({ length: pageSize }, (_, index) => (
                  <div
                    key={index}
                    className="rounded-3xl border border-ac-border bg-ac-surface/75 p-1.5 motion-safe:animate-pulse"
                  >
                    <div className="aspect-[2.17/1] max-h-64 rounded-[1.2rem] bg-ac-secondary" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-3/5 rounded-full bg-ac-secondary" />
                      <div className="h-6 w-4/5 rounded-full bg-ac-secondary" />
                      <div className="h-9 w-2/5 rounded-full bg-ac-secondary" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {currentResult && 'error' in currentResult && (
            <div className="rounded-3xl border border-ac-border bg-ac-surface/85 px-5 py-12 text-center h-full flex flex-col mt-6 justify-center">
              <div role="alert">
                <h2 className="text-xl font-medium text-ac-text-strong">Couldn’t load events</h2>
                <p className="mt-2 text-sm text-ac-muted">{currentResult.error}</p>
              </div>
              <div>
                <Button
                  onClick={() => {
                    setResult(null)
                    setReload((value) => value + 1)
                  }}
                  className="mt-5"
                >
                  Try again
                </Button>
              </div>
            </div>
          )}
          {data && visibleEvents.length === 0 && (
            <EmptyState
              icon={CalendarX2}
              title={hasFilters ? 'No events match these filters' : 'No upcoming events'}
              message={
                hasFilters
                  ? 'Try broadening your search or clearing active filters.'
                  : 'Be the first to host an activity for others to join.'
              }
              className="rounded-3xl border border-ac-border bg-ac-surface/85 px-5 py-12 mt-6 h-full"
            >
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                {hasFilters && (
                  <Button
                    onClick={() => {
                      setPlaceInput('')
                      changeFilters({ ...defaultFilters, sort: filters.sort })
                    }}
                  >
                    Clear filters
                  </Button>
                )}
                <Link
                  to="/events/new"
                  className="inline-flex items-center gap-2 rounded-full border border-ac-primary bg-ac-surface-elevated px-5 py-2 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary"
                >
                  <Plus size={16} aria-hidden="true" />
                  Create event
                </Link>
              </div>
            </EmptyState>
          )}
          {currentResult && 'data' in currentResult && visibleEvents.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <p role="status" className="flex items-center gap-2 text-sm text-ac-text">
                  <CalendarDays aria-hidden="true" className="size-4 text-ac-primary-strong" />
                  <span>
                    {currentResult.data.total}{' '}
                    {currentResult.data.total === 1 ? 'event' : 'events'} found
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    to="/map"
                    className="inline-flex items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-surface-elevated/90 px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-surface-elevated sm:text-sm"
                  >
                    <MapPin size={15} className="text-[#E11D48]" aria-hidden="true" />
                    Campus map
                  </Link>
                  <Link
                    to="/events/new"
                    className="inline-flex items-center gap-1.5 rounded-full border border-ac-primary bg-ac-secondary px-3.5 py-1.5 text-xs font-medium text-ac-text-strong shadow-xs transition-colors hover:border-ac-primary-strong hover:bg-ac-primary-strong hover:text-ac-on-primary sm:text-sm"
                  >
                    <Plus size={15} aria-hidden="true" />
                    Create event
                  </Link>
                </div>
              </div>
              <div className="custom-scrollbar -mr-4 max-h-[75vh] overflow-y-auto p-3">
                <div className={gridClass}>
                  {visibleEvents.map((event) => {
                    const status = currentResult.statuses[event.id]
                    const joinStatus =
                      event.creator.id === userId
                        ? 'Your event'
                        : (status && applicationLabels[status]) ||
                          (event.free_slots <= 0 ? 'Event full' : undefined)
                    return (
                      <EventCard
                        key={event.id}
                        event={event}
                        onJoin={handleJoin}
                        joinStatus={joinStatus}
                        isJoining={joiningId === event.id}
                        joinDisabled={joiningId !== null}
                        joinError={
                          joinFeedback?.eventId === event.id ? joinFeedback.error : undefined
                        }
                      />
                    )
                  })}
                </div>
              </div>

              {currentResult.data.totalPages > 1 && (
                <div className="mt-auto shrink-0">
                  <EventsPagination
                    page={currentResult.data.page}
                    totalPages={currentResult.data.totalPages}
                    onPageChange={(page) => {
                      setQuery({ filters, page })
                      setJoinFeedback(null)
                    }}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </div>
      <JoinEventTicketModal
        event={ticketEvent}
        onClose={() => setTicketEvent(null)}
        onConfirmJoin={handleConfirmTicketJoin}
      />
    </main>
  )
}
