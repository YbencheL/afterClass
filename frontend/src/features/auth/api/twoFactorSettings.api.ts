import { API_BASE_URL } from '../../../shared/api/apiConfig'
import { apiFetch } from '../../../shared/api/apiFetch'

type TwoFactorSetupResponse = {
  status: string
  qrCode: string
  message?: string
}

export async function getTwoFactorSetup(): Promise<string> {
  const response = await apiFetch('/users/2fa/setup')

  const result: TwoFactorSetupResponse = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Failed to generate 2FA QR code')
  }

  return result.qrCode
}

export async function confirmTwoFactorSetup(code: string): Promise<void> {
  const response = await apiFetch('/users/2fa/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ code }),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Failed to confirm 2FA')
  }
}

export async function disableTwoFactor(code: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/users/2fa/disable`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ code }),
  })

  const result = (await response.json().catch(() => null)) as { message?: string } | null

  if (!response.ok) {
    throw new Error(result?.message || 'Failed to disable 2FA')
  }
}
