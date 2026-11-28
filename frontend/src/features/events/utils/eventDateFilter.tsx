export function matchesDateFilter(startsAt: string, dateFilter: string): boolean {
  if (dateFilter === '') {
    return true
  }

  const eventDate = new Date(startsAt)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (dateFilter === 'today') {
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    return eventDate >= today && eventDate < tomorrow
  }

  if (dateFilter === 'next-week') {
    const nextMonday = new Date(today)
    const daysUntilMonday = 7 - ((today.getDay() + 6) % 7)

    nextMonday.setDate(today.getDate() + daysUntilMonday)

    const nextSundayEnd = new Date(nextMonday)
    nextSundayEnd.setDate(nextMonday.getDate() + 7)

    return eventDate >= nextMonday && eventDate < nextSundayEnd
  }

  return true
}
