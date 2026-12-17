export type MemoryFilter = 'all' | 'attended'
export type MemorySort = 'recent' | 'rated' | 'loved'

export type MemoryUser = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
}

export type MemoryPhoto = {
  id: string
  image_url: string
  caption: string | null
  created_at: string
  uploader: MemoryUser
}

export type MemoryReview = {
  id: string
  score: number
  comment: string | null
  created_at: string
  rater: MemoryUser
}

export type MemoryComment = {
  id: string
  content: string
  created_at: string
  author: MemoryUser
}

export type MemoryEvent = {
  id: string
  title: string
  category: string
  place: string
  description: string
  cover_image_url: string | null
  starts_at: string
  ends_at: string
  needed_people: number
  accepted_count: number
  creator: MemoryUser & {
    bio: string | null
    created_at: string
  }
  average_rating: number | null
  rating_count: number
  featured_review: MemoryReview | null
  photos: MemoryPhoto[]
  photo_count: number
  hearts_count: number
  has_hearted: boolean
  comments_count: number
  viewer_attended: boolean
  viewer_is_creator: boolean
  has_rated: boolean
  can_rate: boolean
  can_post_photos: boolean
}

export type MemoryDetail = MemoryEvent & {
  ratings: MemoryReview[]
  comments: MemoryComment[]
}

export type MemoriesListResponse = {
  status: 'success'
  data: {
    memories: MemoryEvent[]
  }
}

export type MemoryDetailResponse = {
  status: 'success'
  data: {
    memory: MemoryDetail
  }
}

export type AddMemoryPhotoResponse = {
  status: 'success'
  data: {
    photo: MemoryPhoto
  }
}

export type ToggleHeartResponse = {
  status: 'success'
  data: {
    has_hearted: boolean
    hearts_count: number
  }
}

export type AddMemoryCommentResponse = {
  status: 'success'
  data: {
    comment: MemoryComment
  }
}
