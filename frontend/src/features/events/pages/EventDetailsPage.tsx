import EventDetailsHeader from '../components/EventDetailsHeader'
import EventDetailsCard from '../components/EventDetailsCard'
import type { ApplicationStatus } from '../types/event.types'

export default function EventDetailsPage() {
  const isCreator = true
  const applicationStatus: ApplicationStatus | null = null
  return (
    <main className="mx-auto max-w-[1440px] px-2 pb-2 mt-2">
      <div
        className="relative isolate flex h-[98dvh] flex-col
        overflow-hidden rounded-4xl border border-[#e0d9ee]
        bg-[#edeaf8] pt-24 pb-2 px-2"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div
          className="flex min-h-0 flex-1 flex-col
          rounded-4xl bg-[#ffffff]/51 p-4 gap-4"
        >
          {/* Event details header */}
          {/* <div className="flex items-center gap-2 px-6 py-1">
            <button
              type="button"
              aria-label="Go back"
              className="cursor-pointer bg-[#e3e0ee] rounded-full"
            >
              <ChevronLeft />
            </button>
            <h1 className="text-2xl">Event's full details</h1>
          </div> */}
          <EventDetailsHeader isCreator={isCreator} applicationStatus={applicationStatus} />

          {/* Event details content */}
          <div className="grid min-h-0 flex-1 grid-cols-2 gap-4">
            {/* Left panel */}
            <EventDetailsCard isCreator={isCreator} applicationStatus={applicationStatus} />

            {/* Right panel */}
            <div
              className="overflow-y-auto rounded-3xl
              border-4 border-white bg-[#eeebf8] p-3"
            >
              Participants and requests
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
