import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type {
  ApplicationStatus,
  EventListQuery,
  EventsResponse,
  CreateEventRequest,
  CreateEventResponse,
  CreatedEvent,
  JoinedEvent,
  MyEventsResponse,
  EventDetails,
  EventDetailsResponse,
  EventApplicationsResponse,
  EventImage,
} from '../types/event.types'
import type {
  CreateRatingRequest,
  CreateRatingResponse,
  EventRatingsResponse,
} from '../types/rating.types'

async function fetchEventData<T>(path: string, errorMessage: string, options?: RequestInit) {
  const response = await apiFetch(path, options)

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new ApiError(
      typeof error?.message === 'string' ? error.message : errorMessage,
      response.status,
      typeof error?.code === 'string' ? error.code : null,
    )
  }

  return (await response.json()) as T
}

export function listEvents(query: EventListQuery = {}, signal?: AbortSignal) {
  const params = new URLSearchParams()
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(name, String(value))
  }

  const search = params.toString()
  return fetchEventData<EventsResponse>(
    search ? `/events?${search}` : '/events',
    'Failed to load events.',
    {
      signal,
    },
  )
}

export async function getApplicationStatus(eventId: string, signal?: AbortSignal) {
  const event = await getEventDetails(eventId, signal)

  return event.my_application_status
}

export async function applyToEvent(eventId: string) {
  const { data } = await fetchEventData<{
    data: { application: { status: ApplicationStatus } }
  }>(`/events/${encodeURIComponent(eventId)}/applications`, 'Failed to send your application.', {
    method: 'POST',
  })

  return data.application.status
}

export async function createEvent(payload: CreateEventRequest) {
  const { data } = await fetchEventData<CreateEventResponse>('/events', 'Failed to create event.', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  return data.event
}

export async function updateEvent(eventId: string, payload: CreateEventRequest) {
  const { data } = await fetchEventData<{ data: { event: EventDetails } }>(
    `/events/${encodeURIComponent(eventId)}`,
    'Failed to update event.',
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  )
  return data.event
}

export async function deleteEventCover(eventId: string) {
  await fetchEventData(
    `/uploads/events/${encodeURIComponent(eventId)}/cover`,
    'Failed to remove event cover.',
    { method: 'DELETE' },
  )
}

export async function listCreatedEvents(signal?: AbortSignal) {
  const { data } = await fetchEventData<MyEventsResponse<CreatedEvent>>(
    '/events/me/created',
    'Failed to load your created events.',
    { signal },
  )

  return data.events
}

export async function listJoinedEvents(signal?: AbortSignal) {
  const { data } = await fetchEventData<MyEventsResponse<JoinedEvent>>(
    '/events/me/joined',
    'Failed to load your joined events.',
    { signal },
  )

  return data.events
}

export async function getEventDetails(
  eventId: string,
  signal?: AbortSignal,
): Promise<EventDetails> {
  const { data } = await fetchEventData<EventDetailsResponse>(
    `/events/${encodeURIComponent(eventId)}`,
    'Failed to load event details.',
    { signal },
  )

  return data.event
}

export async function listEventApplications(eventId: string, signal?: AbortSignal) {
  const { data } = await fetchEventData<EventApplicationsResponse>(
    `/events/${encodeURIComponent(eventId)}/applications`,
    'Failed to load participation requests.',
    { signal },
  )

  return data.applications
}

export async function acceptApplication(applicationId: string) {
  await fetchEventData(
    `/applications/${encodeURIComponent(applicationId)}/accept`,
    'Failed to accept application.',
    { method: 'POST' },
  )
}

export async function rejectApplication(applicationId: string) {
  await fetchEventData(
    `/applications/${encodeURIComponent(applicationId)}/reject`,
    'Failed to reject application.',
    { method: 'POST' },
  )
}

export async function kickApplication(applicationId: string) {
  await fetchEventData(
    `/applications/${encodeURIComponent(applicationId)}/kick`,
    'Failed to remove member.',
    { method: 'POST' },
  )
}

export async function cancelEvent(eventId: string) {
  await fetchEventData(`/events/${encodeURIComponent(eventId)}`, 'Failed to cancel event.', {
    method: 'DELETE',
  })
}

export async function withdrawApplication(eventId: string) {
  await fetchEventData(
    `/events/${encodeURIComponent(eventId)}/applications/me`,
    'Failed to withdraw your application.',
    { method: 'DELETE' },
  )
}

export async function uploadEventCover(eventId: string, file: File) {
  const formData = new FormData()

  formData.append('file', file)

  const { data } = await fetchEventData<{
    status: 'success'
    data: {
      cover_image_url: string
    }
  }>(`/uploads/events/${encodeURIComponent(eventId)}/cover`, 'Failed to upload event cover.', {
    method: 'POST',
    body: formData,
  })

  return data.cover_image_url
}

export async function uploadEventImage(eventId: string, file: File) {
  const formData = new FormData()

  formData.append('file', file)

  const { data } = await fetchEventData<{
    status: 'success'
    data: {
      image: EventImage
      cover_image_url: string
    }
  }>(`/uploads/events/${encodeURIComponent(eventId)}/images`, 'Failed to upload event image.', {
    method: 'POST',
    body: formData,
  })

  return data.image
}

export async function deleteEventImage(eventId: string, imageId: string) {
  const { data } = await fetchEventData<{
    status: 'success'
    data: {
      cover_image_url: string | null
    }
  }>(
    `/uploads/events/${encodeURIComponent(eventId)}/images/${encodeURIComponent(imageId)}`,
    'Failed to delete event image.',
    { method: 'DELETE' },
  )

  return data.cover_image_url
}

export async function getEventRatings(eventId: string, signal?: AbortSignal) {
  const { data } = await fetchEventData<EventRatingsResponse>(
    `/events/${encodeURIComponent(eventId)}/ratings`,
    'Failed to load event ratings.',
    { signal },
  )

  return data
}

export async function createRating(eventId: string, payload: CreateRatingRequest) {
  const { data } = await fetchEventData<CreateRatingResponse>(
    `/events/${encodeURIComponent(eventId)}/ratings`,
    'Failed to submit rating.',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  )

  return data.rating
}
