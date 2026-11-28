import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type { FriendsResponse, FriendActionResponse } from '../types/friend.types'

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

export async function listFriends(signal?: AbortSignal) {
  const response = await fetchFriendData<FriendsResponse>('/friends', 'Failed to load friends.', {
    signal,
  })

  return response.data
}

export async function addFriend(userId: string) {
  return fetchFriendData<FriendActionResponse>(
    `/friends/${encodeURIComponent(userId)}`,
    'Failed to add friend.',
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
