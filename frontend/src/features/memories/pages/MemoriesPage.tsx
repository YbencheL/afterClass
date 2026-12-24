import { ArrowDownWideNarrow, Camera } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listMemories, toggleMemoryHeart } from '../api/memories.api'
import MemoryCard from '../components/MemoryCard'
import MemoryDetailModal from '../components/MemoryDetailModal'
import type { MemoryEvent, MemoryFilter, MemorySort } from '../types/memory.types'
import '../../landing/landing.css'
import Button from '../../../shared/ui/Button'
import EmptyState from '../../../shared/ui/EmptyState'
import FilterDropdown from '../../../shared/ui/FilterDropdown'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

const sortOptions = [
  { value: 'recent', label: 'Most recent' },
  { value: 'rated', label: 'Highest rated' },
  { value: 'loved', label: 'Most loved' },
]

export default function MemoriesPage() {
  const [filter, setFilter] = useState<MemoryFilter>('all')
  const [sort, setSort] = useState<MemorySort>('recent')
  const [memories, setMemories] = useState<MemoryEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [togglingHeartId, setTogglingHeartId] = useState<string | null>(null)
  const [activeModal, setActiveModal] = useState<{
    memory: MemoryEvent
    focus: 'photos' | 'rate' | 'comments'
    photoId?: string
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await listMemories(filter, sort, controller.signal)
        if (!controller.signal.aborted) {
          setMemories(data)
          setError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load memories.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void load()
    return () => controller.abort()
  }, [filter, sort, reloadKey])

  async function handleToggleHeart(memory: MemoryEvent) {
    if (togglingHeartId) return
    setTogglingHeartId(memory.id)
    try {
      const result = await toggleMemoryHeart(memory.id)
      setMemories((prev) =>
        prev.map((item) =>
          item.id === memory.id
            ? { ...item, has_hearted: result.has_hearted, hearts_count: result.hearts_count }
            : item,
        ),
      )
    } finally {
      setTogglingHeartId(null)
    }
  }

  return (
    <main className="mt-2 min-h-[calc(100dvh-6rem)] w-full px-2 pb-2">
      <div className="relative isolate flex min-h-[98dvh] flex-col overflow-hidden rounded-[2rem] border border-ac-border bg-ac-background pt-24 pb-4">
        <div className="hero-rings" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-ac-background opacity-90"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 45% 45%, color-mix(in srgb, var(--color-ac-primary) 26%, transparent), transparent 55%), radial-gradient(ellipse at 0% 100%, color-mix(in srgb, var(--color-ac-success) 12%, transparent), transparent 55%), radial-gradient(ellipse at 100% 100%, color-mix(in srgb, var(--color-ac-secondary) 65%, transparent), transparent 65%)',
          }}
        />

        <div className="mx-auto flex min-h-0 w-full max-w-[1680px] flex-1 flex-col gap-5 px-4 sm:px-7 lg:px-10">
          {/* Header */}
          <header className="flex flex-col gap-4 border-b border-ac-border pb-5">
            <div>
              <h1 className="text-3xl tracking-tight text-ac-text-strong sm:text-4xl">Memories</h1>
              <p className="mt-1 text-sm text-ac-muted sm:text-base">
                Revisit past events through the photos and reviews shared by people who were there.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex w-fit items-center rounded-full border border-ac-border bg-ac-surface-elevated/90 p-1 shadow-sm backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => {
                    if (filter !== 'all') {
                      setIsLoading(true)
                      setFilter('all')
                    }
                  }}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    filter === 'all'
                      ? 'bg-ac-secondary text-ac-text-strong shadow-xs ring-1 ring-ac-border-strong'
                      : 'text-ac-muted hover:text-ac-text-strong'
                  }`}
                >
                  All past events
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (filter !== 'attended') {
                      setIsLoading(true)
                      setFilter('attended')
                    }
                  }}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all ${
                    filter === 'attended'
                      ? 'bg-ac-secondary text-ac-text-strong shadow-xs ring-1 ring-ac-border-strong'
                      : 'text-ac-muted hover:text-ac-text-strong'
                  }`}
                >
                  I attended
                </button>
              </div>

              <div className="flex items-center gap-3">
                {!isLoading && !error && (
                  <span className="hidden rounded-full border border-ac-border bg-ac-surface-elevated/85 px-3 py-1.5 text-xs font-medium text-ac-text shadow-xs sm:inline-flex">
                    {memories.length} {memories.length === 1 ? 'memory' : 'memories'}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-ac-muted">Sort by</span>
                  <FilterDropdown
                    ariaLabel="Sort memories"
                    icon={ArrowDownWideNarrow}
                    value={sort}
                    options={sortOptions}
                    onChange={(value) => {
                      setIsLoading(true)
                      setSort(value as MemorySort)
                    }}
                    align="right"
                    className="min-w-[155px]"
                  />
                </div>
              </div>
            </div>
          </header>

          {/* Content */}
          {isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16">
              <LoadingSpinner size={36} className="text-ac-primary-strong" />
              <p className="text-sm text-ac-muted">Loading memories...</p>
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-ac-border bg-ac-surface/85 px-5 py-12 text-center">
              <div role="alert">
                <h2 className="text-xl font-medium text-ac-text-strong">Couldn&apos;t load memories</h2>
                <p className="mt-2 text-sm text-ac-muted">{error}</p>
              </div>
              <Button
                onClick={() => {
                  setIsLoading(true)
                  setError('')
                  setReloadKey((k) => k + 1)
                }}
                className="mt-5"
              >
                Try again
              </Button>
            </div>
          ) : memories.length === 0 ? (
            <EmptyState
              icon={Camera}
              title={
                filter === 'attended'
                  ? 'No past events you attended yet'
                  : 'No past event memories yet'
              }
              message={
                filter === 'attended'
                  ? 'Once an event you joined or hosted ends, you can rate it and share photos here.'
                  : 'Finished events, attendee reviews, and community photos will appear here.'
              }
              className="flex-1 rounded-3xl border border-ac-border bg-ac-surface/85 px-5 py-12"
            >
              <Link
                to="/explore"
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-ac-secondary px-5 py-2 text-sm font-medium text-ac-text-strong transition-colors hover:bg-ac-primary-strong hover:text-ac-on-primary"
              >
                Explore events
              </Link>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:gap-6">
              {memories.map((memory) => (
                <MemoryCard
                  key={memory.id}
                  memory={memory}
                  isTogglingHeart={togglingHeartId === memory.id}
                  onToggleHeart={(item) => void handleToggleHeart(item)}
                  onOpenModal={(item, focus = 'comments', photoId) =>
                    setActiveModal({ memory: item, focus, photoId })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <MemoryDetailModal
        memory={activeModal?.memory ?? null}
        initialFocus={activeModal?.focus ?? 'comments'}
        initialPhotoId={activeModal?.photoId}
        onClose={() => setActiveModal(null)}
        onMemoryUpdated={() => setReloadKey((k) => k + 1)}
      />
    </main>
  )
}
