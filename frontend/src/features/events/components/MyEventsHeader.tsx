import { Link } from 'react-router'
import type { MyEventsFilters } from '../types/event.types'
import { categoryImages } from '../utils/categoryImages'
import { CalendarDays, MapPin, Tag, ListFilter, ChevronDown, RotateCcw } from 'lucide-react'

type MyEventsHeaderProps = {
  activeTab: 'created' | 'joined'
  onTabChange: (tab: 'created' | 'joined') => void
  filters: MyEventsFilters
  onFiltersChange: (filters: MyEventsFilters) => void
}

export default function MyEventsHeader({
  activeTab,
  onTabChange,
  filters,
  onFiltersChange,
}: MyEventsHeaderProps) {
  function updateFilter(key: keyof MyEventsFilters, value: string) {
    onFiltersChange({
      ...filters,
      [key]: value,
    })
  }

  const hasActiveFilters =
    filters.date !== '' ||
    filters.location !== '' ||
    filters.category !== 'all' ||
    filters.status !== 'all'

  function resetFilters() {
    onFiltersChange({
      date: '',
      location: '',
      category: 'all',
      status: 'all',
    })
  }
  return (
    <header
      className="grid w-full shrink-0 grid-cols-1
      items-center gap-3 px-3 pb-4
      sm:grid-cols-[minmax(0,1fr)_auto] sm:px-6
      min-[1350px]:flex min-[1350px]:gap-4"
    >
      <div
        className="order-1 flex w-full shrink-0 items-center
       rounded-full bg-[#f9f9fe] p-1 sm:w-fit"
      >
        <button
          type="button"
          onClick={() => onTabChange('created')}
          className={`flex-1 whitespace-nowrap cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
            activeTab === 'created' ? 'bg-[#ded7ef]' : 'bg-transparent'
          }`}
        >
          Created events
        </button>
        <button
          type="button"
          onClick={() => onTabChange('joined')}
          className={`flex-1 whitespace-nowrap cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
            activeTab === 'joined' ? 'bg-[#ded7ef]' : 'bg-transparent'
          }`}
        >
          Joined events
        </button>
      </div>
      {/* Separator */}
      <div
        aria-hidden="true"
        className="order-2 hidden h-8 w-px shrink-0
    bg-[#B8B0C8] min-[1350px]:block"
      />
      <div
        className="order-3 grid grid-cols-2 items-center
        gap-2 sm:col-span-2 md:grid-cols-4
        min-[1350px]:flex min-[1350px]:gap-3"
      >
        {' '}
        {/* Date filter */}
        <div className="relative flex min-w-0 items-center rounded-full bg-[#f9f9fe]">
          <CalendarDays
            size={18}
            className="pointer-events-none absolute left-3 min-[1350px]:left-4"
          />

          <select
            name="my-events-date"
            value={filters.date}
            onChange={(e) => updateFilter('date', e.target.value)}
            aria-label="Filter by date"
            className="w-full min-w-0 cursor-pointer appearance-none
            rounded-full bg-transparent py-3 pl-9 pr-7
            text-xs outline-none sm:text-sm
            min-[1350px]:w-auto min-[1350px]:pl-11
            min-[1350px]:pr-10"
          >
            <option value="">Any date</option>
            <option value="today">Today</option>
            <option value="next-week">Next week</option>
          </select>

          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-2 min-[1350px]:right-4"
          />
        </div>
        {/* Location filter */}
        <div className="relative flex min-w-0 items-center rounded-full bg-[#f9f9fe]">
          <MapPin size={18} className="pointer-events-none absolute left-3 min-[1350px]:left-4" />

          <input
            type="text"
            name="my-events-location"
            placeholder="All locations"
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
            aria-label="Filter by location"
            className="w-full min-w-0 rounded-full bg-transparent
            py-3 pl-9 pr-3 text-xs outline-none
            placeholder:text-ac-text sm:text-sm
            min-[1350px]:w-40 min-[1350px]:pl-11"
          />
        </div>
        {/* Category filter */}
        <div className="relative flex min-w-0 items-center rounded-full bg-[#f9f9fe]">
          <Tag size={18} className="pointer-events-none absolute left-3 min-[1350px]:left-4" />

          <select
            name="my-events-category"
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            aria-label="Filter by category"
            className="w-full min-w-0 cursor-pointer appearance-none
            rounded-full bg-transparent py-3 pl-9 pr-7
            text-xs outline-none sm:text-sm
            min-[1350px]:w-auto min-[1350px]:pl-11
            min-[1350px]:pr-10"
          >
            <option value="all">All categories</option>

            {Object.keys(categoryImages).map((category) => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>

          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-2 min-[1350px]:right-4"
          />
        </div>
        <div className="relative flex min-w-0 items-center rounded-full bg-[#f9f9fe]">
          <ListFilter
            size={18}
            className="pointer-events-none absolute left-3 min-[1350px]:left-4"
          />
          <select
            name="my-events-status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            aria-label="Filter by status"
            className="w-full min-w-0 cursor-pointer appearance-none
            rounded-full bg-transparent py-3 pl-9 pr-7
            text-xs outline-none sm:text-sm
            min-[1350px]:w-auto min-[1350px]:pl-11
            min-[1350px]:pr-10"
          >
            <option value="all">All statuses</option>

            {activeTab === 'created' ? (
              <>
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </>
            ) : (
              <>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="withdrawn">Left</option>
              </>
            )}
          </select>
          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-2 min-[1350px]:right-4"
          />
        </div>
        <button
          type="button"
          onClick={resetFilters}
          aria-label="Reset filters"
          title="Reset filters"
          disabled={!hasActiveFilters}
          className={`size-10 shrink-0 cursor-pointer
  items-center justify-center rounded-full
  bg-[#f9f9fe] transition-colors hover:bg-[#ded7ef]
  ${hasActiveFilters ? 'flex' : 'hidden min-[1350px]:invisible min-[1350px]:flex'}`}
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <Link
        to="/events/new"
        className={`order-2 w-full shrink-0 rounded-full
        border border-[#cfc4e6] bg-[#dcd2ef]
        px-5 py-3 text-center text-sm text-[#333333]
        whitespace-nowrap transition-colors hover:bg-[#cfc4e6]
        sm:w-auto min-[1350px]:order-4 min-[1350px]:ml-auto
        ${activeTab === 'joined' ? 'hidden sm:block sm:invisible' : ''}`}
      >
        Create event
      </Link>
    </header>
  )
}
