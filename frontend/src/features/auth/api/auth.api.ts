import type {
  RegisterResponse,
  RegisterRequest,
  LoginRequest,
  LoginResponse,
  LoginResult,
} from '../types/auth.types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

export async function registerUser(data: RegisterRequest): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Registration failed')
  }

  return result as RegisterResponse
}

export async function loginUser(data: LoginRequest): Promise<LoginResult> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || 'Login failed')
  }

  return result as LoginResult
}

export async function loginAsGuest(): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/guest`, {
    method: 'POST',
    credentials: 'include',
  })

  const result = await response.json().catch(() => null)

  if (!response.ok || !result) {
    throw new Error(result?.message || 'Unable to continue as guest')
  }

  return result as LoginResponse
}

export async function getCurrentUser(): Promise<LoginResponse | null> {
  const fetchUser = () =>
    fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      credentials: 'include',
    })

  let response = await fetchUser()

  if (response.status === 401) {
    const refreshed = await refreshSession()

    if (!refreshed) {
      return null
    }

    response = await fetchUser()
  }

  if (response.status === 401) {
    return null
  }

  if (!response.ok) {
    throw new Error('Failed to get current user')
  }

  const result: { status: string; user: LoginResponse | null } = await response.json()

  return result.user
}

export async function logoutUser(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Logout failed')
  }
}

let refreshPromise: Promise<boolean> | null = null

export function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      })

      if (response.status === 401) {
        return false
      }

      if (!response.ok) {
        throw new Error('Unable to refresh session')
      }

      return true
    })().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

export async function verifyTwoFactor(pendingToken: string, code: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/users/2fa/validate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ pendingToken, code }),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.message || '2FA verification failed')
  }

  return result as LoginResponse
}
