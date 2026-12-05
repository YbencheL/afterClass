import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type {
  ChatRoomsResponse,
  ChatMessagesResponse,
  MarkAsReadResponse,
} from '../types/chat.types'

async function fetchChatData<T>(path: string, errorMessage: string, options?: RequestInit) {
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

export async function listChatRooms(signal?: AbortSignal) {
  const { data } = await fetchChatData<ChatRoomsResponse>('/rooms', 'Failed to load chat rooms.', {
    signal,
  })

  return data.rooms
}

export async function getChatMessages(roomId: string, beforeId?: number, signal?: AbortSignal) {
  const params = new URLSearchParams()

  params.set('limit', '20')

  if (beforeId !== undefined) {
    params.set('before_id', String(beforeId))
  }

  const { data } = await fetchChatData<ChatMessagesResponse>(
    `/rooms/${encodeURIComponent(roomId)}/messages?${params.toString()}`,
    'Failed to load chat messages.',
    { signal },
  )

  return data
}

export async function markChatAsRead(roomId: string, lastReadMessageId: number) {
  const { data } = await fetchChatData<MarkAsReadResponse>(
    `/rooms/${encodeURIComponent(roomId)}/read`,
    'Failed to mark messages as read.',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        last_read_message_id: lastReadMessageId,
      }),
    },
  )

  return data
}
