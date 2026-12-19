import { Link } from 'react-router'
import type { MyEventsFilters } from '../types/event.types'
import { categoryImages } from '../utils/categoryImages'
import { CalendarDays, MapPin, Tag, ListFilter, RotateCcw } from 'lucide-react'
import FilterDropdown from '../../../shared/ui/FilterDropdown'

type MyEventsHeaderProps = {
  activeTab: 'created' | 'joined' | 'saved'
  onTabChange: (tab: 'created' | 'joined' | 'saved') => void
  filters: MyEventsFilters
  onFiltersChange: (filters: MyEventsFilters) => void
}

const dateOptions = [
  { value: '', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'next-week', label: 'Next week' },
]

const categoryOptions = [
  { value: 'all', label: 'All categories' },
  ...Object.keys(categoryImages).map((category) => ({
    value: category,
    label: category.charAt(0).toUpperCase() + category.slice(1),
  })),
]

const createdStatusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'ongoing', label: 'Ongoing' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const joinedStatusOptions = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Left' },
]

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
        <button
          type="button"
          onClick={() => onTabChange('saved')}
          className={`flex-1 whitespace-nowrap cursor-pointer rounded-full px-4 py-2 text-sm transition-colors ${
            activeTab === 'saved' ? 'bg-[#ded7ef]' : 'bg-transparent'
          }`}
        >
          Saved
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
        <FilterDropdown
          ariaLabel="Filter by date"
          icon={CalendarDays}
          value={filters.date}
          options={dateOptions}
          onChange={(value) => updateFilter('date', value)}
          buttonClassName="border-transparent bg-[#f9f9fe] shadow-none"
        />

        {/* Location filter */}
        <div className="relative flex min-w-0 items-center rounded-full bg-[#f9f9fe]">
          <MapPin
            size={16}
            className="pointer-events-none absolute left-3.5 text-[#59555f]"
          />

          <input
            type="text"
            name="my-events-location"
            placeholder="All locations"
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
            aria-label="Filter by location"
            className="w-full min-w-0 rounded-full bg-transparent
            py-2.5 pl-9 pr-3 text-xs outline-none
            placeholder:text-ac-text sm:text-sm
            min-[1350px]:w-40"
          />
        </div>

        <FilterDropdown
          ariaLabel="Filter by category"
          icon={Tag}
          value={filters.category}
          options={categoryOptions}
          onChange={(value) => updateFilter('category', value)}
          buttonClassName="border-transparent bg-[#f9f9fe] shadow-none"
        />

        <FilterDropdown
          ariaLabel="Filter by status"
          icon={ListFilter}
          value={filters.status}
          options={activeTab === 'created' ? createdStatusOptions : joinedStatusOptions}
          onChange={(value) => updateFilter('status', value)}
          buttonClassName="border-transparent bg-[#f9f9fe] shadow-none"
        />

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
        ${activeTab !== 'created' ? 'hidden sm:block sm:invisible' : ''}`}
      >
        Create event
      </Link>
    </header>
  )
}
