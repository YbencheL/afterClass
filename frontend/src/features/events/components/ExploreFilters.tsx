import {
  ArrowDownWideNarrow,
  CalendarDays,
  MapPin,
  RotateCcw,
  Tag,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import type { EventSort } from '../types/event.types'
import FilterDropdown from '../../../shared/ui/FilterDropdown'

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

const dateOptions = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Next 7 days' },
]

const categoryOptions = [
  { value: '', label: 'All categories' },
  ...categories.map((category) => ({
    value: category,
    label: category[0].toUpperCase() + category.slice(1),
  })),
]

const sortOptions = [
  { value: 'soonest', label: 'Soonest' },
  { value: 'newest', label: 'Newest' },
  { value: 'for_you', label: 'For you' },
]

export type EventFilters = {
  category: string
  place: string
  date: 'any' | 'today' | 'week'
  sort: EventSort
  freeSpotsOnly: boolean
  fitsSchedule: boolean
}

type ExploreFiltersProps = {
  filters: EventFilters
  placeInput: string
  onPlaceInput: (value: string) => void
  onChange: (filters: EventFilters) => void
  hasActiveFilters?: boolean
  onClearFilters?: () => void
}

const iconClass = 'pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#59555f]'

export default function ExploreFilters({
  filters,
  placeInput,
  onPlaceInput,
  onChange,
  hasActiveFilters = false,
  onClearFilters,
}: ExploreFiltersProps) {
  return (
    <div
      role="group"
      aria-label="Filter and sort events"
      className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 lg:flex lg:flex-wrap lg:items-center"
    >
      <FilterDropdown
        ariaLabel="Filter by date"
        icon={CalendarDays}
        value={filters.date}
        options={dateOptions}
        onChange={(value) => onChange({ ...filters, date: value as EventFilters['date'] })}
        className="min-w-[140px]"
      />

      <form
        className="relative flex min-w-0 items-center rounded-full border border-white bg-white/85 shadow-sm transition-colors focus-within:bg-white"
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
          className="mr-1 ml-1 shrink-0 cursor-pointer rounded-full bg-[#e4dcf7] px-3 py-1.5 text-sm font-medium transition-colors hover:bg-[#d8cbf1] focus-visible:outline-2 focus-visible:outline-violet-600"
        >
          Apply
        </button>
      </form>

      <FilterDropdown
        ariaLabel="Filter by category"
        icon={Tag}
        value={filters.category}
        options={categoryOptions}
        onChange={(value) => onChange({ ...filters, category: value })}
        className="min-w-[165px]"
      />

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

      <button
        type="button"
        aria-pressed={filters.fitsSchedule}
        onClick={() =>
          onChange({
            ...filters,
            fitsSchedule: !filters.fitsSchedule,
          })
        }
        className={`
    inline-flex w-full cursor-pointer items-center justify-center
    gap-2 rounded-full border px-4 py-2.5
    text-sm shadow-sm transition-all duration-200
    hover:shadow-md focus-visible:outline-2
    focus-visible:outline-violet-600 lg:w-auto
    ${
      filters.fitsSchedule
        ? 'border-violet-200 bg-[#e4dcf7]'
        : 'border-white bg-white/85 text-zinc-800 hover:bg-white'
    }
  `}
      >
        {filters.fitsSchedule ? (
          <ToggleRight className="size-5 text-violet-600" />
        ) : (
          <ToggleLeft className="size-5 text-zinc-500" />
        )}
        Fits my schedule
      </button>
      {hasActiveFilters && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#d6cbed] bg-[#efeaf9] px-4 py-2.5 text-sm font-medium text-[#442477] shadow-sm transition-colors hover:bg-[#e3dcf7] focus-visible:outline-2 focus-visible:outline-violet-600 lg:w-auto"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Clear
        </button>
      )}
      <div className="flex items-center gap-2 lg:ml-auto">
        <span className="hidden text-xs font-medium text-[#59555f] sm:inline">Sort by</span>
        <FilterDropdown
          ariaLabel="Sort events"
          icon={ArrowDownWideNarrow}
          value={filters.sort}
          options={sortOptions}
          onChange={(value) => onChange({ ...filters, sort: value as EventSort })}
          align="right"
          className="w-full min-w-[135px] lg:w-auto"
        />
      </div>
    </div>
  )
}
