import { CalendarDays, CalendarX2, ExternalLink, MapPin, Plus, UsersRound, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import { applyToEvent, getApplicationStatus, listEvents } from '../api/events.api'
import EventCard from '../components/EventCard'
import ExploreFilters, { type EventFilters } from '../components/ExploreFilters'
import JoinEventTicketModal from '../components/JoinEventTicketModal'
import Um6pCampusMap, { type EventMapCluster } from '../components/Um6pCampusMap'
import { categoryImages } from '../utils/categoryImages'
import type { ApplicationStatus, Event, EventsResponse } from '../types/event.types'
import '../../landing/landing.css'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import StatusBadge from '../../../shared/ui/StatusBadge'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import { useToast } from '../../../shared/ui/useToast'

const defaultFilters: EventFilters = {
  category: '',
  place: '',
  date: 'any',
  sort: 'soonest',
  freeSpotsOnly: true,
  fitsSchedule: false,
}

const applicationLabels = {
  pending: 'Request pending',
  accepted: 'Joined',
  rejected: 'Request declined',
  withdrawn: undefined,
}

const statusVariants: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'primary'> = {
  Joined: 'success',
  'Request pending': 'warning',
  'Request declined': 'danger',
  'Event full': 'neutral',
  'Your event': 'primary',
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

type ApplicationStatuses = Partial<Record<string, ApplicationStatus | null>>
type MapQuery = { filters: EventFilters }
type MapResult =
  | { query: MapQuery; data: EventsResponse['data']; statuses: ApplicationStatuses }
  | { query: MapQuery; error: string }

function getDateRange(date: EventFilters['date']) {
  if (date === 'any') return {}

  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + (date === 'today' ? 1 : 7))
  end.setMilliseconds(-1)

  return { from: start.toISOString(), to: end.toISOString() }
}

export default function CampusMapPage() {
  const { user } = useAuth()
  const userId = user?.id
  const { showToast } = useToast()

  const [query, setQuery] = useState<MapQuery>({ filters: defaultFilters })
  const [placeInput, setPlaceInput] = useState('')
  const [result, setResult] = useState<MapResult | null>(null)
  const [reload, setReload] = useState(0)
  const [selectedCluster, setSelectedCluster] = useState<EventMapCluster | null>(null)
  const [joiningId, setJoiningId] = useState<string | null>(null)
  const [joinFeedback, setJoinFeedback] = useState<{ eventId: string; error: string } | null>(null)
  const [ticketEvent, setTicketEvent] = useState<Event | null>(null)

  const currentResult = result?.query === query ? result : null
  const data = currentResult && 'data' in currentResult ? currentResult.data : null
  const { filters } = query

  const visibleEvents = (data?.events ?? []).filter(
    (event) => event.status === 'open' && (!filters.freeSpotsOnly || event.free_slots > 0),
  )

  const activeClusterEvents = selectedCluster
    ? selectedCluster.events
        .map((ev) => visibleEvents.find((item) => item.id === ev.id))
        .filter((ev): ev is Event => Boolean(ev))
    : []

  const hasFilters = Boolean(
    filters.category ||
      filters.place ||
      filters.date !== 'any' ||
      !filters.freeSpotsOnly ||
      filters.fitsSchedule,
  )

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const { filters } = query

    async function loadEvents() {
      try {
        const { data } = await listEvents(
          {
            page: 1,
            limit: 50,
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

        const statuses: ApplicationStatuses = {}
        await Promise.all(
          data.events
            .filter((event) => event.creator.id !== userId)
            .map(async (event) => {
              try {
                statuses[event.id] = await getApplicationStatus(event.id, signal)
              } catch {
                // Keep map usable even if an individual status lookup fails.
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
            error: error instanceof Error ? error.message : 'Failed to load campus events.',
          })
        }
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [query, reload, userId])

  function changeFilters(nextFilters: EventFilters) {
    setQuery({ filters: nextFilters })
    setSelectedCluster(null)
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

  function getJoinStatus(event: Event) {
    if (!currentResult || !('statuses' in currentResult)) return undefined
    if (event.creator.id === userId) return 'Your event'
    const appStatus = currentResult.statuses[event.id]
    return (
      (appStatus && applicationLabels[appStatus]) ||
      (event.free_slots <= 0 ? 'Event full' : undefined)
    )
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

        <header className="shrink-0 border-b border-ac-border px-4 pt-6 pb-4 sm:px-7 sm:pt-2 lg:px-9">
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
          aria-label="UM6P Benguerir campus events map"
          className="relative flex min-h-0 flex-1 flex-col gap-2 px-4 pt-2 pb-3 sm:px-7 lg:px-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p role="status" className="flex items-center gap-2 text-sm text-ac-text">
              <MapPin aria-hidden="true" className="size-4 text-[#EA4335]" />
              <span>
                {!currentResult
                  ? 'Loading campus map…'
                  : `${visibleEvents.length} open ${visibleEvents.length === 1 ? 'event' : 'events'} on UM6P Benguerir campus`}
              </span>
            </p>

            <div className="flex items-center gap-2">
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-surface-elevated/90 px-3.5 py-1.5 text-xs font-medium text-ac-text-strong shadow-xs transition-colors hover:bg-ac-surface-elevated sm:text-sm"
              >
                Grid view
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

          {!currentResult ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-ac-border bg-ac-surface/75">
              <LoadingSpinner size={36} className="text-ac-primary-strong" />
              <p className="text-sm text-ac-muted">Loading UM6P campus map...</p>
            </div>
          ) : 'error' in currentResult ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-ac-border bg-ac-surface/85 px-5 py-12 text-center">
              <div role="alert">
                <h2 className="text-xl font-medium text-ac-text-strong">Couldn&apos;t load campus events</h2>
                <p className="mt-2 text-sm text-ac-muted">{currentResult.error}</p>
              </div>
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
          ) : (
            <div className="relative min-h-0 flex-1">
              <Um6pCampusMap
                mode="explore"
                events={visibleEvents}
                selectedClusterId={selectedCluster?.id ?? null}
                onSelectCluster={(cluster) => setSelectedCluster(cluster)}
                className="h-full w-full"
              />

              {visibleEvents.length === 0 && (
                <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-ac-background/55 p-4 backdrop-blur-[2px]">
                  <EmptyState
                    icon={CalendarX2}
                    title="No open events match these filters"
                    message="Try clearing filters or create a new event on campus."
                    className="max-w-md rounded-3xl border border-ac-border bg-ac-surface-elevated/95 px-6 py-8 shadow-lg"
                  >
                    <div className="mt-2 flex flex-wrap justify-center gap-2">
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
                        className="inline-flex items-center gap-1.5 rounded-full border border-ac-primary bg-ac-surface-elevated px-5 py-2 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary"
                      >
                        <Plus size={16} aria-hidden="true" />
                        Create event
                      </Link>
                    </div>
                  </EmptyState>
                </div>
              )}

              {/* Single event preview card */}
              {selectedCluster && activeClusterEvents.length === 1 && (
                <div className="absolute right-3 bottom-3 left-3 z-40 sm:left-auto sm:w-[375px]">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSelectedCluster(null)}
                      aria-label="Close event preview"
                      className="absolute -top-2.5 -right-2.5 z-50 grid size-8 cursor-pointer place-items-center rounded-full border border-ac-border bg-ac-surface-elevated text-ac-muted shadow-md transition-colors hover:bg-ac-hover hover:text-ac-text-strong"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                    <EventCard
                      event={activeClusterEvents[0]}
                      onJoin={handleJoin}
                      joinStatus={getJoinStatus(activeClusterEvents[0])}
                      isJoining={joiningId === activeClusterEvents[0].id}
                      joinDisabled={joiningId !== null}
                      joinError={
                        joinFeedback?.eventId === activeClusterEvents[0].id
                          ? joinFeedback.error
                          : undefined
                      }
                    />
                  </div>
                </div>
              )}

              {/* Multi-event cluster list drawer */}
              {selectedCluster && activeClusterEvents.length > 1 && (
                <div className="absolute right-3 bottom-3 left-3 z-40 flex max-h-[68%] flex-col overflow-hidden rounded-3xl border border-ac-border bg-ac-surface-elevated/95 shadow-[0_18px_45px_rgba(0,0,0,0.24)] backdrop-blur-md sm:top-16 sm:bottom-3 sm:left-auto sm:max-h-none sm:w-[410px]">
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-ac-border bg-ac-surface px-4 py-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-ac-text-strong">
                        {selectedCluster.areaName}
                      </h2>
                      <p className="text-xs text-ac-muted">
                        {activeClusterEvents.length} open events in this area
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCluster(null)}
                      aria-label="Close area events list"
                      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
                    {activeClusterEvents.map((ev) => {
                      const joinStatus = getJoinStatus(ev)
                      const start = new Date(ev.starts_at)
                      const end = new Date(ev.ends_at)
                      const cover =
                        resolveImageUrl(ev.cover_image_url) ||
                        categoryImages[ev.category] ||
                        categoryImages.other

                      return (
                        <article
                          key={ev.id}
                          className="flex flex-col gap-2.5 rounded-2xl border border-ac-border bg-ac-surface p-3 transition-colors hover:border-ac-border-strong hover:bg-ac-hover"
                        >
                          <div className="flex items-start gap-3">
                            <Link to={`/events/${ev.id}`} className="shrink-0">
                              <img
                                src={cover}
                                alt={ev.title}
                                className="size-16 rounded-xl object-cover"
                              />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong capitalize">
                                  {ev.category}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-ac-muted tabular-nums">
                                  <UsersRound className="size-3.5" aria-hidden="true" />
                                  {ev.accepted_count}/{ev.needed_people}
                                </span>
                              </div>
                              <Link
                                to={`/events/${ev.id}`}
                                className="mt-1 block truncate text-sm font-semibold text-ac-text-strong hover:text-ac-primary-strong hover:underline"
                              >
                                {ev.title}
                              </Link>
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-ac-muted">
                                <CalendarDays className="size-3 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {dateFormat.format(start)} · {timeFormat.format(start)} –{' '}
                                  {timeFormat.format(end)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-ac-border pt-2">
                            <Link
                              to={`/events/${ev.id}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-ac-primary-strong hover:underline"
                            >
                              Details <ExternalLink size={13} aria-hidden="true" />
                            </Link>

                            {joinStatus ? (
                              <StatusBadge
                                variant={statusVariants[joinStatus] ?? 'primary'}
                                size="sm"
                              >
                                {joinStatus}
                              </StatusBadge>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleJoin(ev)}
                                disabled={joiningId !== null}
                                className="cursor-pointer rounded-full border border-ac-primary bg-ac-secondary px-3.5 py-1 text-xs font-medium text-ac-text-strong transition-colors hover:border-ac-primary-strong hover:bg-ac-primary-strong hover:text-ac-on-primary disabled:opacity-60"
                              >
                                {joiningId === ev.id ? 'Sending…' : 'Join Event'}
                              </button>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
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
