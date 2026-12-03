import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type {
  NotificationsResponse,
  UnreadCountResponse,
  NotificationActionResponse,
} from '../types/notification.types'

async function fetchNotificationData<T>(path: string, errorMessage: string, options?: RequestInit) {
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

export async function listNotifications(signal?: AbortSignal) {
  const response = await fetchNotificationData<NotificationsResponse>(
    '/notifications',
    'Failed to load notifications.',
    { signal },
  )

  return response.data.notifs
}

export async function getUnreadCount(signal?: AbortSignal) {
  const response = await fetchNotificationData<UnreadCountResponse>(
    '/notifications/unread-count',
    'Failed to load unread notifications count.',
    { signal },
  )

  return response.count
}

export async function markNotificationAsRead(notificationId: string) {
  return fetchNotificationData<NotificationActionResponse>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    'Failed to mark notification as read.',
    { method: 'PATCH' },
  )
}

export async function markAllNotificationsAsRead() {
  return fetchNotificationData<NotificationActionResponse>(
    '/notifications/read-all',
    'Failed to mark all notifications as read.',
    { method: 'PATCH' },
  )
}
