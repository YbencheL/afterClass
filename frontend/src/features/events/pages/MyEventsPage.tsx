import { useLocation, useNavigate } from 'react-router'
import { useState, useEffect } from 'react'
import { CheckCircle, X, AlertCircle, Bookmark } from 'lucide-react'
import MyEventsHeader from '../components/MyEventsHeader'
import CreatedEvents from '../components/CreatedEvents'
import JoinedEvents from '../components/JoinedEvents'
import EventCard from '../components/EventCard'
import JoinEventTicketModal from '../components/JoinEventTicketModal'
import type { Event, MyEventsFilters } from '../types/event.types'
import { applyToEvent, listCreatedEvents, listJoinedEvents } from '../api/events.api'
import { listSavedEvents } from '../api/features.api'
import type { CreatedEvent, JoinedEvent } from '../types/event.types'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import { useToast } from '../../../shared/ui/useToast'

export default function MyEventsPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [successMessage, setSuccessMessage] = useState<string>(location.state?.successMessage ?? '')
  const [activeTab, setActiveTab] = useState<'created' | 'joined' | 'saved'>('created')
  const [filters, setFilters] = useState<MyEventsFilters>({
    date: '',
    location: '',
    category: 'all',
    status: 'all',
  })
  const [createdEvents, setCreatedEvents] = useState<CreatedEvent[]>([])
  const [joinedEvents, setJoinedEvents] = useState<JoinedEvent[]>([])
  const [savedEvents, setSavedEvents] = useState<Event[]>([])
  const [ticketEvent, setTicketEvent] = useState<Event | null>(null)
  const { showToast } = useToast()

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!successMessage) return

    const timer = setTimeout(() => {
      setSuccessMessage('')
    }, 5000)

    return () => clearTimeout(timer)
  }, [successMessage])

  useEffect(() => {
    if (location.state?.successMessage) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      })
    }
  }, [location, navigate])

  function handleTabChange(tab: 'created' | 'joined' | 'saved') {
    if (tab === activeTab) return

    setIsLoading(true)
    setError('')
    setActiveTab(tab)

    setFilters((previous) => ({
      ...previous,
      status: 'all',
    }))
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadEvents() {
      try {
        if (activeTab === 'created') {
          const events = await listCreatedEvents(controller.signal)

          if (!controller.signal.aborted) {
            setCreatedEvents(events)
          }
        } else if (activeTab === 'joined') {
          const events = await listJoinedEvents(controller.signal)

          if (!controller.signal.aborted) {
            setJoinedEvents(events)
          }
        } else {
          const events = await listSavedEvents(controller.signal)

          if (!controller.signal.aborted) {
            setSavedEvents(events)
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return

        setError(err instanceof Error ? err.message : 'Failed to load events.')
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadEvents()

    return () => controller.abort()
  }, [activeTab, refreshKey])

  const hasActiveFilters =
    filters.date !== '' ||
    filters.location !== '' ||
    filters.category !== 'all' ||
    filters.status !== 'all'

  function resetFilters() {
    setFilters({
      date: '',
      location: '',
      category: 'all',
      status: 'all',
    })
  }

  return (
    <>
      {successMessage && (
        <div
          role="status"
          className="fixed top-24 right-4 z-50 flex items-center gap-3
          rounded-xl border border-emerald-300/70 bg-emerald-50
          p-4 text-ac-success shadow-lg dark:border-emerald-900/60 dark:bg-emerald-950/80"
        >
          <CheckCircle className="size-6 shrink-0" />

          <p className="text-sm">{successMessage}</p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccessMessage('')}
            className="cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>
      )}

      <main className="mt-2 w-full px-2 pb-2">
        <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-ac-border bg-ac-background pt-24 pb-2 px-2">
          <div className="hero-rings" aria-hidden="true" />

          {/* Header and filters */}
          {/* <div className="px-6 py-4">My Events Header</div>
           */}
          <MyEventsHeader
            activeTab={activeTab}
            onTabChange={handleTabChange}
            filters={filters}
            onFiltersChange={setFilters}
          />

          {/* Events list */}
          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto rounded-4xl border border-ac-border bg-ac-surface p-4">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-3">
                <LoadingSpinner size={36} className="text-ac-primary-strong" />
                <p className="text-sm text-ac-muted">Loading your events...</p>
              </div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <AlertCircle size={36} className="text-ac-danger" />

                <h3 className="text-lg text-ac-text-strong">Unable to load events</h3>

                <p className="text-sm text-ac-muted">{error}</p>

                <Button
                  onClick={() => {
                    setIsLoading(true)
                    setError('')
                    setRefreshKey((prev) => prev + 1)
                  }}
                  className="mt-2"
                >
                  Try again
                </Button>
              </div>
            ) : activeTab === 'created' ? (
              <CreatedEvents
                filters={filters}
                events={createdEvents}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={resetFilters}
              />
            ) : activeTab === 'joined' ? (
              <JoinedEvents
                filters={filters}
                events={joinedEvents}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={resetFilters}
              />
            ) : savedEvents.length === 0 ? (
              <EmptyState
                icon={Bookmark}
                title="No saved events yet"
                message="Bookmark events on Explore or from an event page to keep them here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:gap-7">
                {savedEvents
                  .filter(
                    (ev) =>
                      (filters.category === 'all' || ev.category === filters.category) &&
                      (!filters.location.trim() ||
                        ev.place.toLowerCase().includes(filters.location.trim().toLowerCase())),
                  )
                  .map((ev) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      onJoin={(target) => setTicketEvent(target)}
                    />
                  ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <JoinEventTicketModal
        event={ticketEvent}
        onClose={() => setTicketEvent(null)}
        onConfirmJoin={async (target) => {
          await applyToEvent(target.id)
          showToast({ message: `Join request sent for "${target.title}".`, variant: 'success' })
        }}
      />
    </>
  )
}
