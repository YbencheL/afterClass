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
    <header className="flex w-full flex-wrap items-center gap-4 px-6 pb-4">
      <div className="flex shrink-0 items-center rounded-full bg-[#f9f9fe] p-1">
        <button
          type="button"
          onClick={() => onTabChange('created')}
          className={`cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
            activeTab === 'created' ? 'bg-[#ded7ef]' : 'bg-transparent'
          }`}
        >
          Created events
        </button>

        <button
          type="button"
          onClick={() => onTabChange('joined')}
          className={`cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
            activeTab === 'joined' ? 'bg-[#ded7ef]' : 'bg-transparent'
          }`}
        >
          Joined events
        </button>
      </div>

      {/* Separator */}
      <div aria-hidden="true" className="h-8 w-px shrink-0 bg-[#B8B0C8]" />
      <div className="flex flex-wrap items-center justify-center gap-3">
        {/* Date filter */}
        <div className="relative flex items-center rounded-full bg-[#f9f9fe]">
          <CalendarDays size={18} className="pointer-events-none absolute left-4" />

          <select
            value={filters.date}
            onChange={(e) => updateFilter('date', e.target.value)}
            aria-label="Filter by date"
            className="cursor-pointer appearance-none rounded-full
      bg-transparent py-3 pl-11 pr-10 text-sm outline-none"
          >
            <option value="">Any date</option>
            <option value="today">Today</option>
            <option value="next-week">Next week</option>
          </select>

          <ChevronDown size={16} className="pointer-events-none absolute right-4" />
        </div>

        {/* Location filter */}
        <div className="relative flex items-center rounded-full bg-[#f9f9fe]">
          <MapPin size={18} className="pointer-events-none absolute left-4" />

          <input
            type="text"
            placeholder="All locations"
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
            aria-label="Filter by location"
            className="w-40 rounded-full bg-transparent
      py-3 pl-11 pr-4 text-sm outline-none
      placeholder:text-[#333333]"
          />
        </div>

        {/* Category filter */}
        <div className="relative flex items-center rounded-full bg-[#f9f9fe]">
          <Tag size={18} className="pointer-events-none absolute left-4" />

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            aria-label="Filter by category"
            className="cursor-pointer appearance-none rounded-full
      bg-transparent py-3 pl-11 pr-10 text-sm outline-none"
          >
            <option value="all">All categories</option>

            {Object.keys(categoryImages).map((category) => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>

          <ChevronDown size={16} className="pointer-events-none absolute right-4" />
        </div>

        <div className="relative flex items-center rounded-full bg-[#f9f9fe]">
          <ListFilter size={18} className="pointer-events-none absolute left-4" />
          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            aria-label="Filter by status"
            className="cursor-pointer appearance-none rounded-full
  bg-transparent py-3 pl-11 pr-10 text-sm outline-none"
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
          <ChevronDown size={16} className="pointer-events-none absolute right-4" />
        </div>
        <button
          type="button"
          onClick={resetFilters}
          aria-label="Reset filters"
          title="Reset filters"
          disabled={!hasActiveFilters}
          className={`flex size-10 shrink-0 cursor-pointer
          items-center justify-center rounded-full
        bg-[#f9f9fe] transition-colors hover:bg-[#ded7ef]
         ${hasActiveFilters ? 'visible' : 'invisible'}`}
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <Link
        to="/events/new"
        className={`ml-auto shrink-0 rounded-full border border-[#cfc4e6]
    bg-[#dcd2ef] px-6 py-3 text-[#333333]
    transition-colors hover:bg-[#cfc4e6] ${activeTab === 'joined' ? 'invisible' : 'visible'}`}
      >
        Create event
      </Link>
    </header>
  )
}
