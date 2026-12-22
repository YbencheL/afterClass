export type FriendshipStatus = 'none' | 'friends' | 'pending_sent' | 'pending_received' | 'self'

export type Friend = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  is_online: boolean
  already_invited: boolean
}

export type FriendRequestItem = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  requested_at: string
  is_online: boolean
}

export type FriendRequestsData = {
  incoming: FriendRequestItem[]
  outgoing: FriendRequestItem[]
}

export type FriendsResponse = {
  status: 'success'
  data: Friend[]
}

export type FriendRequestsResponse = {
  status: 'success'
  data: FriendRequestsData
}

export type FriendActionResponse = {
  status: 'success'
  message: string
  friendship_status?: FriendshipStatus
}

export type PublicUserStats = {
  events_hosted: number
  events_attended: number
  average_rating: number | null
  ratings_count: number
}

export type PublicUser = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  is_online?: boolean
  friendship_status?: FriendshipStatus
  stats?: PublicUserStats
  badges?: string[]
}

export type PublicUserResponse = {
  status: 'success'
  data: PublicUser
}

export type PublicUsersResponse = {
  status: 'success'
  data: PublicUser[]
}
