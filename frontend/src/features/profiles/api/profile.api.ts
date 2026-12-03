import { apiFetch } from '../../../shared/api/apiFetch'

export type UpdateProfileRequest = {
  username?: string
  display_name?: string
  bio?: string
}

export async function updateProfile(data: UpdateProfileRequest): Promise<void> {
  const response = await apiFetch('/auth/me', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || `Failed to update profile (${response.status})`)
  }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const response = await apiFetch(
    '/auth/me/password',
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    },
    {
      retryOnUnauthorized: false,
    },
  )

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || `Failed to change password (${response.status})`)
  }
}

export async function uploadAvatar(file: File): Promise<string> {
  const formData = new FormData()

  formData.append('file', file)

  const response = await apiFetch('/uploads/avatar', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || 'Failed to upload profile picture.')
  }

  const { data } = await response.json()

  return data.avatar_url
}

export async function deleteAvatar(): Promise<void> {
  const response = await apiFetch('/uploads/avatar', {
    method: 'DELETE',
  })

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || 'Failed to remove profile picture.')
  }
}
