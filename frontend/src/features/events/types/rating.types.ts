import type { Event } from './event.types'

export type CreateRatingRequest = {
  score: number
  comment?: string
}

export type CreatedRating = {
  id: string
  event_id: string
  score: number
  comment: string | null
  created_at: string
}

export type EventRating = CreatedRating & {
  rater_id: string
  rater: Event['creator']
}

export type EventRatingsData = {
  ratings: EventRating[]
  average_rating: number | null
  rating_count: number
}

export type EventRatingsResponse = {
  status: 'success'
  data: EventRatingsData
}

export type CreateRatingResponse = {
  status: 'success'
  data: {
    rating: CreatedRating
  }
}
