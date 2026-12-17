import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type {
  AddMemoryCommentResponse,
  AddMemoryPhotoResponse,
  MemoriesListResponse,
  MemoryDetailResponse,
  MemoryFilter,
  MemorySort,
  ToggleHeartResponse,
} from '../types/memory.types'

async function fetchMemoryJson<T>(path: string, errorMessage: string, options?: RequestInit) {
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

export async function listMemories(
  filter: MemoryFilter,
  sort: MemorySort,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ filter, sort })
  const response = await fetchMemoryJson<MemoriesListResponse>(
    `/memories?${params.toString()}`,
    'Failed to load memories.',
    { signal },
  )
  return response.data.memories
}

export async function getMemoryDetails(eventId: string, signal?: AbortSignal) {
  const response = await fetchMemoryJson<MemoryDetailResponse>(
    `/memories/${encodeURIComponent(eventId)}`,
    'Failed to load event memories.',
    { signal },
  )
  return response.data.memory
}

export async function uploadMemoryPhoto(eventId: string, file: File, caption?: string) {
  const formData = new FormData()
  formData.append('file', file)
  if (caption?.trim()) {
    formData.append('caption', caption.trim())
  }

  const response = await fetchMemoryJson<AddMemoryPhotoResponse>(
    `/memories/${encodeURIComponent(eventId)}/photos`,
    'Failed to upload memory photo.',
    {
      method: 'POST',
      body: formData,
    },
  )

  return response.data.photo
}

export async function deleteMemoryPhoto(eventId: string, photoId: string) {
  await fetchMemoryJson<{ status: string }>(
    `/memories/${encodeURIComponent(eventId)}/photos/${encodeURIComponent(photoId)}`,
    'Failed to remove memory photo.',
    { method: 'DELETE' },
  )
}

export async function toggleMemoryHeart(eventId: string) {
  const response = await fetchMemoryJson<ToggleHeartResponse>(
    `/memories/${encodeURIComponent(eventId)}/heart`,
    'Failed to update reaction.',
    { method: 'POST' },
  )
  return response.data
}

export async function addMemoryComment(eventId: string, content: string) {
  const response = await fetchMemoryJson<AddMemoryCommentResponse>(
    `/memories/${encodeURIComponent(eventId)}/comments`,
    'Failed to post comment.',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: content.trim() }),
    },
  )
  return response.data.comment
}
