import { refreshSession } from '../../features/auth/api/auth.api'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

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
