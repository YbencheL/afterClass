import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type {
  FriendsResponse,
  FriendRequestsResponse,
  FriendActionResponse,
  FriendshipStatus,
  PublicUserResponse,
  PublicUsersResponse,
} from '../types/friend.types'

async function fetchFriendData<T>(path: string, errorMessage: string, options?: RequestInit) {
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

export async function listFriends(signal?: AbortSignal, eventId?: string) {
  const path = eventId ? `/friends?eventId=${encodeURIComponent(eventId)}` : '/friends'

  const response = await fetchFriendData<FriendsResponse>(path, 'Failed to load friends.', {
    signal,
  })

  return response.data
}

export async function listFriendRequests(signal?: AbortSignal) {
  const response = await fetchFriendData<FriendRequestsResponse>(
    '/friends/requests',
    'Failed to load friend requests.',
    { signal },
  )

  return response.data
}

export async function getFriendshipStatus(userId: string, signal?: AbortSignal) {
  const response = await fetchFriendData<{
    status: 'success'
    friendship_status: FriendshipStatus
  }>(`/friends/status/${encodeURIComponent(userId)}`, 'Failed to load friendship status.', {
    signal,
  })

  return response.friendship_status
}

export async function addFriend(userId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}`,
    'Failed to send friend request.',
    { method: 'POST' },
  )
}

export async function acceptFriendRequest(userId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}/accept`,
    'Failed to accept friend request.',
    { method: 'POST' },
  )
}

export async function declineFriendRequest(userId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}/decline`,
    'Failed to decline friend request.',
    { method: 'POST' },
  )
}

export async function removeFriend(userId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}`,
    'Failed to remove friend.',
    { method: 'DELETE' },
  )
}

export async function searchUsers(query: string, signal?: AbortSignal) {
  const response = await fetchFriendData<PublicUsersResponse>(
    `/users/search?q=${encodeURIComponent(query.trim())}`,
    'Failed to search users.',
    { signal },
  )

  return response.data
}

export async function findUserByUsername(username: string, signal?: AbortSignal) {
  const response = await fetchFriendData<PublicUserResponse>(
    `/users/${encodeURIComponent(username.trim())}`,
    'Failed to find user.',
    { signal },
  )

  return response.data
}

export async function inviteFriend(userId: string, eventId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}/invite`,
    'Failed to invite friend.',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ eventId }),
    },
  )
}
