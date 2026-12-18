import { API_BASE_URL } from '../api/apiConfig'

const rawBaseUrl = import.meta.env.BASE_URL || '/'
const BASE_URL = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`

export function resolveImageUrl(url: string | null | undefined) {
  if (!url) return undefined

  if (url.startsWith('/events/defaults/')) {
    return new URL(`${BASE_URL}${url.replace(/^\/+/, '')}`, window.location.origin).toString()
  }

  const apiUrl = new URL(API_BASE_URL, window.location.origin)

  return new URL(url, apiUrl.origin).toString()
}
