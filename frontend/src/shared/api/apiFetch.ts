import { refreshSession } from '../../features/auth/api/auth.api'
import { API_BASE_URL } from './apiConfig'

export async function apiFetch(
  path: string,
  options: RequestInit = {},
  config: { retryOnUnauthorized?: boolean } = {},
): Promise<Response> {
  const sendRequest = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...options,
      credentials: 'include',
    })

  let response = await sendRequest()

  if (response.status === 401 && config.retryOnUnauthorized !== false) {
    const refreshed = await refreshSession()

    if (refreshed) {
      response = await sendRequest()
    }
  }

  return response
}
