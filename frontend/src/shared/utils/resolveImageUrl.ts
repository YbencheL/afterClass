const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

export function resolveImageUrl(url: string | null | undefined) {
  if (!url) return undefined

  const apiUrl = new URL(API_BASE_URL, window.location.origin)

  return new URL(url, apiUrl.origin).toString()
}
