import { API_BASE_URL } from '../api/apiConfig'

export function resolveImageUrl(url: string | null | undefined) {
  if (!url) return undefined

  const apiUrl = new URL(API_BASE_URL, window.location.origin)

  return new URL(url, apiUrl.origin).toString()
}
