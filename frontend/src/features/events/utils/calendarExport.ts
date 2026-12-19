import type { Event } from '../types/event.types'

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

export function buildGoogleCalendarUrl(event: Pick<Event, 'title' | 'place' | 'description' | 'starts_at' | 'ends_at'>): string {
  const start = formatIcsDate(new Date(event.starts_at))
  const end = formatIcsDate(new Date(event.ends_at))
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    location: event.place,
    details: event.description?.trim() || 'Campus event organized on AfterClass.',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function downloadEventIcs(event: Pick<Event, 'id' | 'title' | 'place' | 'description' | 'starts_at' | 'ends_at'>): void {
  const start = formatIcsDate(new Date(event.starts_at))
  const end = formatIcsDate(new Date(event.ends_at))
  const now = formatIcsDate(new Date())

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AfterClass//Campus Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@afterclass`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(event.place)}`,
    `DESCRIPTION:${escapeIcsText(event.description?.trim() || 'Campus event organized on AfterClass.')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  const safeName = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event'
  link.download = `${safeName}.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
