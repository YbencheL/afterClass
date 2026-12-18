function normalizeApiBaseUrl(raw?: string): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '')
  if (!trimmed) return '/api'

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.pathname === '/' || parsed.pathname === '') {
        parsed.pathname = '/api'
        return parsed.toString().replace(/\/+$/, '')
      }
    } catch {
      // Keep the trimmed value if URL parsing fails
    }
  }

  return trimmed
}

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL)

export function getBackendConnectionWarning(): string {
  if (
    API_BASE_URL.startsWith('/') &&
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('github.io')
  ) {
    return 'Backend API is not connected on this GitHub Pages site (VITE_API_BASE_URL is not configured).'
  }

  return 'Unable to reach the backend server right now. If it is waking up, wait a moment and try again.'
}
