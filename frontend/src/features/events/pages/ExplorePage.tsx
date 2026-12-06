import { CalendarX2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/hooks/useAuth'
import { applyToEvent, getApplicationStatus, listEvents } from '../api/events.api'
import EventCard from '../components/EventCard'
import EventsPagination from '../components/EventsPagination'
import ExploreFilters, { type EventFilters } from '../components/ExploreFilters'
import type { ApplicationStatus, Event, EventsResponse } from '../types/event.types'

import '../../landing/landing.css'

const pageSize = 6
const defaultFilters: EventFilters = {
  category: '',
  place: '',
  date: 'any',
  sort: 'soonest',
  freeSpotsOnly: false,
}
const applicationLabels = {
  pending: 'Request pending',
  accepted: 'Joined',
  rejected: 'Request declined',
  withdrawn: undefined,
}
const gridClass = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:gap-7'
const secondaryButtonClass =
  'cursor-pointer rounded-full border border-[#d7c9f0] bg-[#e9e0f8] px-4 py-2 text-sm font-medium text-violet-950 hover:bg-violet-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600'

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

  const currentResult = result?.query === query ? result : null
  const data = currentResult && 'data' in currentResult ? currentResult.data : null
  const { filters } = query
  const visibleEvents = data?.events ?? []
  const hasFilters = Boolean(
    filters.category || filters.place || filters.date !== 'any' || filters.freeSpotsOnly,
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

  async function handleJoin(event: Event) {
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
    setJoiningId(event.id)
    try {
      const status = await applyToEvent(event.id)
      setResult((previous) =>
        previous && 'statuses' in previous
          ? { ...previous, statuses: { ...previous.statuses, [event.id]: status } }
          : previous,
      )
    } catch (error) {
      setJoinFeedback({
        eventId: event.id,
        error: error instanceof Error ? error.message : 'Failed to send your application.',
      })
    } finally {
      setJoiningId(null)
      setReload((value) => value + 1)
    }
  }

  return (
    <main className="mx-auto min-h-[calc(100dvh-6rem)] max-w-[1440px] px-2 pb-2 mt-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-[2rem] border border-[#e0d9ee] bg-[#edeaf8] pt-20">
        <div className="hero-rings" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_45%_45%,#e1d6fa,transparent_55%),radial-gradient(ellipse_at_0%_100%,#d7eee1,transparent_55%),radial-gradient(ellipse_at_100%_100%,#c8d1fa,transparent_65%),linear-gradient(135deg,#f2eee8,#eeebf9_48%)]"
        />
        <header className="shrink-0 border-b border-white/80 px-4 pt-6 pb-5 sm:px-7 sm:pt-8 lg:px-9">
          <ExploreFilters
            filters={filters}
            placeInput={placeInput}
            onPlaceInput={setPlaceInput}
            onChange={changeFilters}
          />
        </header>
        <section
          aria-label="Event results"
          className="flex min-h-0 flex-1 flex-col gap-5 px-4 pb-7 sm:px-7 lg:px-9"
        >
          {joinFeedback && !data?.events.some((event) => event.id === joinFeedback.eventId) && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 bg-white/80 px-4 py-3 text-sm text-red-800"
            >
              {joinFeedback.error}
            </p>
          )}
          {!currentResult && (
            <>
              <p role="status" className="text-sm text-zinc-700">
                Loading events…
              </p>
              <div className={gridClass} aria-hidden="true">
                {Array.from({ length: pageSize }, (_, index) => (
                  <div
                    key={index}
                    className="rounded-3xl bg-white/65 p-1.5 motion-safe:animate-pulse"
                  >
                    <div className="aspect-[2.17/1] max-h-64 rounded-[1.2rem] bg-[#ded6ef]" />
                    <div className="space-y-3 p-4">
                      <div className="h-3 w-3/5 rounded-full bg-[#e4ddef]" />
                      <div className="h-6 w-4/5 rounded-full bg-[#e4ddef]" />
                      <div className="h-9 w-2/5 rounded-full bg-[#e4ddef]" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {currentResult && 'error' in currentResult && (
            <div className="rounded-3xl border border-white bg-white/75 px-5 py-12 text-center h-full flex flex-col mt-6 justify-center">
              <div role="alert">
                <h2 className="text-xl font-medium">Couldn’t load events</h2>
                <p className="mt-2 text-sm text-zinc-700">{currentResult.error}</p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null)
                    setReload((value) => value + 1)
                  }}
                  className={`mt-5 ${secondaryButtonClass}`}
                >
                  Try again
                </button>
              </div>
            </div>
          )}
          {data && visibleEvents.length === 0 && (
            <div className="rounded-3xl border border-white bg-white/75 px-5 py-12 text-center mt-6 h-full flex flex-col justify-center">
              <CalendarX2 aria-hidden="true" className="mx-auto mb-3 size-8 text-violet-700" />
              <h2 className="text-xl font-medium">
                {hasFilters ? 'No events match these filters' : 'No upcoming events'}
              </h2>
              {hasFilters && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaceInput('')
                      changeFilters({ ...defaultFilters, sort: filters.sort })
                    }}
                    className={`mt-5 ${secondaryButtonClass} `}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          )}
          {currentResult && 'data' in currentResult && visibleEvents.length > 0 && (
            <>
              {/* <p role="status" className="flex items-center gap-2 text-sm text-zinc-700">
                <CalendarDays aria-hidden="true" className="size-4" />
                {currentResult.data.total} {currentResult.data.total === 1 ? 'event' : 'events'}
              </p> */}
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
    </main>
  )
}
