import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'

import type {
  AdminUsersResponse,
  AdminUserResponse,
  UpdateAdminUserRequest,
  UpdateAdminUserResponse,
} from '../types/admin.types'

async function fetchAdminData<T>(
  path: string,
  errorMessage: string,
  options?: RequestInit,
): Promise<T> {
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

export async function listAdminUsers(signal?: AbortSignal) {
  const { data } = await fetchAdminData<AdminUsersResponse>(
    '/admin/users',
    'Failed to load users.',
    { signal },
  )

  return data.safeUsers
}

export async function getAdminUser(userId: string, signal?: AbortSignal) {
  const { data } = await fetchAdminData<AdminUserResponse>(
    `/admin/users/${encodeURIComponent(userId)}`,
    'Failed to load user details.',
    { signal },
  )

  return data.safeUser
}

export async function updateAdminUser(userId: string, payload: UpdateAdminUserRequest) {
  const { data } = await fetchAdminData<UpdateAdminUserResponse>(
    `/admin/users/${encodeURIComponent(userId)}`,
    'Failed to update user.',
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
  )

  return data
}

export async function deleteAdminUser(userId: string) {
  await fetchAdminData(`/admin/users/${encodeURIComponent(userId)}`, 'Failed to delete user.', {
    method: 'DELETE',
  })
}
