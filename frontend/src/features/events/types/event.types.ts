export type EventImage = {
  id: string
  image_url: string
  position: number
}

export type Event = {
  id: string
  title: string
  category: string
  place: string
  description: string | null
  needed_people: number
  status: string
  starts_at: string
  ends_at: string
  cover_image_url: string | null
  images?: EventImage[]
  is_saved?: boolean
  friends_attending_count?: number
  waitlist_count?: number
  accepted_count: number
  preview_members?: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }[]
  free_slots: number
  creator: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
}

export type EventSort = 'soonest' | 'newest' | 'for_you'

export type EventListQuery = {
  page?: number
  limit?: number
  category?: string
  place?: string
  from?: string
  to?: string
  sort?: EventSort
  free_slots?: 'true' | 'false'
  fits_schedule?: 'true' | 'false'
}

export type ApplicationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn'

export type EventsResponse = {
  status: string
  data: {
    events: Event[]
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export type CreateEventRequest = {
  title: string
  category: string
  place: string
  needed_people: number
  description?: string
  starts_at: string
  ends_at: string
}

export type CreateEventResponse = {
  status: 'success'
  data: {
    event: Event & {
      created_at: string
      room_id: string
    }
  }
}

export type MyEventsFilters = {
  date: string
  location: string
  category: string
  status: string
}

export type EventStatus = 'open' | 'locked' | 'passed' | 'cancelled'

type MyEvent = Omit<Event, 'status' | 'description' | 'creator'> & {
  status: EventStatus
  state: EventStatus
  description: string
  created_at: string
  room_id: null
  creator: Event['creator'] & {
    bio: string | null
    created_at: string
  }
}

export type CreatedEvent = MyEvent & {
  role: 'creator'
  pending_count: number
}

export type JoinedEvent = MyEvent & {
  role: 'applicant'
  my_application_status: ApplicationStatus | null
}

export type MyEventsResponse<T> = {
  status: 'success'
  data: {
    events: T[]
  }
}

export type EventMember = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
}

export type EventDetails = Event & {
  status: EventStatus
  state: EventStatus | 'past'
  is_creator: boolean
  my_application_status: ApplicationStatus | null
  is_saved?: boolean
  waitlist_count?: number
  my_waitlist_position?: number | null
  room_id: string | null
  creator: Event['creator'] & {
    is_online: boolean
  }
  accepted_members: (EventMember & {
    is_online: boolean
  })[]
}

export type EventDetailsResponse = {
  status: 'success'
  data: {
    event: EventDetails
  }
}

export type EventApplication = {
  id: string
  event_id: string
  applicant_id: string
  status: ApplicationStatus
  created_at: string
  applicant: Event['creator']
}

export type EventApplicationsResponse = {
  status: 'success'
  data: {
    applications: EventApplication[]
  }
}
