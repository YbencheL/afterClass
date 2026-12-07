import {
  ArrowDownWideNarrow,
  CalendarDays,
  ChevronDown,
  MapPin,
  Tag,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import type { EventSort } from '../types/event.types'

const categories = [
  'sports',
  'games',
  'education',
  'social',
  'arts',
  'outdoors',
  'technology',
  'other',
]

export type EventFilters = {
  category: string
  place: string
  date: 'any' | 'today' | 'week'
  sort: EventSort
  freeSpotsOnly: boolean
}

type ExploreFiltersProps = {
  filters: EventFilters
  placeInput: string
  onPlaceInput: (value: string) => void
  onChange: (filters: EventFilters) => void
}

const selectClass =
  'w-full cursor-pointer appearance-none rounded-full border border-white bg-white/85 py-2.5 pr-9 pl-10 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-violet-600'
const iconClass = 'pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2'
const chevronClass = 'pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2'

export default function ExploreFilters({
  filters,
  placeInput,
  onPlaceInput,
  onChange,
}: ExploreFiltersProps) {
  return (
    <div
      role="group"
      aria-label="Filter and sort events"
      className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 lg:flex lg:flex-wrap lg:items-center"
    >
      <label className="relative">
        <span className="sr-only">Date</span>
        <CalendarDays aria-hidden="true" className={iconClass} />
        <select
          name="explore-date"
          value={filters.date}
          onChange={(event) =>
            onChange({ ...filters, date: event.target.value as EventFilters['date'] })
          }
          className={selectClass}
        >
          <option value="any">Any date</option>
          <option value="today">Today</option>
          <option value="week">Next 7 days</option>
        </select>
        <ChevronDown aria-hidden="true" className={chevronClass} />
      </label>

      <form
        className="relative flex min-w-0 items-center rounded-full border border-white bg-white/85 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault()
          const place = placeInput.trim()
          onPlaceInput(place)
          if (place !== filters.place) onChange({ ...filters, place })
        }}
      >
        <MapPin aria-hidden="true" className={iconClass} />
        <input
          type="search"
          name="explore-location"
          aria-label="Filter by location"
          value={placeInput}
          placeholder="Any location"
          maxLength={200}
          onChange={(event) => {
            onPlaceInput(event.target.value)
            if (!event.target.value && filters.place) onChange({ ...filters, place: '' })
          }}
          className="min-w-0 flex-1 rounded-full py-2.5 pr-1 pl-10 text-sm placeholder:text-zinc-600 focus-visible:outline-2 focus-visible:outline-violet-600 lg:w-44"
        />
        <button
          type="submit"
          className="mr-1 shrink-0 cursor-pointer rounded-full bg-[#e4dcf7] px-3 py-1.5 text-sm font-medium hover:bg-[#d8cbf1] focus-visible:outline-2 focus-visible:outline-violet-600 ml-1"
        >
          Apply
        </button>
      </form>

      <label className="relative">
        <span className="sr-only">Category</span>
        <Tag aria-hidden="true" className={iconClass} />
        <select
          name="explore-category"
          value={filters.category}
          onChange={(event) => onChange({ ...filters, category: event.target.value })}
          className={selectClass}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category[0].toUpperCase() + category.slice(1)}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className={chevronClass} />
      </label>
      <button
        type="button"
        aria-pressed={filters.freeSpotsOnly}
        onClick={() =>
          onChange({
            ...filters,
            freeSpotsOnly: !filters.freeSpotsOnly,
          })
        }
        className={`
    inline-flex w-full cursor-pointer items-center justify-center
    gap-2 rounded-full border px-4 py-2.5
    text-sm shadow-sm transition-all duration-200
    hover:shadow-md focus-visible:outline-2
    focus-visible:outline-violet-600 lg:w-auto
    ${
      filters.freeSpotsOnly
        ? 'border-violet-200 bg-[#e4dcf7] '
        : 'border-white bg-white/85 text-zinc-800 hover:bg-white'
    }
  `}
      >
        {filters.freeSpotsOnly ? (
          <ToggleRight className="size-5 text-violet-600" />
        ) : (
          <ToggleLeft className="size-5 text-zinc-500" />
        )}
        Free spots only
      </button>
      <label className="relative lg:ml-auto justify-center items-center">
        <ArrowDownWideNarrow aria-hidden="true" className={iconClass} />
        <select
          name="explore-sort"
          aria-label="Sort events"
          value={filters.sort}
          onChange={(event) => onChange({ ...filters, sort: event.target.value as EventSort })}
          className={selectClass}
        >
          <option value="soonest">Soonest</option>
          <option value="newest">Newest</option>
        </select>
        <ChevronDown aria-hidden="true" className={chevronClass} />
      </label>
    </div>
  )
}
