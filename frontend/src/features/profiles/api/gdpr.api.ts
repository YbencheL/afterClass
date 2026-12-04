import { apiFetch } from '../../../shared/api/apiFetch'

export async function exportPersonalData(): Promise<unknown> {
  const response = await apiFetch('/gdpr/export')

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || 'Failed to export personal data.')
  }

  const { data } = await response.json()

  return data
}

export type DeleteAccountRequest = {
  email: string
  password?: string
  code?: string
}

export async function deleteAccount(payload: DeleteAccountRequest): Promise<void> {
  const response = await apiFetch(
    '/gdpr/delete',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    },
    {
      retryOnUnauthorized: false,
    },
  )

  if (!response.ok) {
    const error = await response.json().catch(() => null)

    throw new Error(error?.message || 'Failed to delete account.')
  }
}
