import { useEffect, useRef } from 'react'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { Event } from '../types/event.types'
import { categoryImages } from './categoryImages'

export const MAX_EVENT_IMAGES = 6

export function getEventFallbackImage(category: string): string {
  return categoryImages[category] ?? categoryImages.other
}

export function getEventGalleryUrls(event: Pick<Event, 'category' | 'cover_image_url' | 'images'>): string[] {
  const fromGallery =
    event.images
      ?.map((image) => resolveImageUrl(image.image_url))
      .filter((url): url is string => Boolean(url)) ?? []

  if (fromGallery.length > 0) {
    return [...new Set(fromGallery)]
  }

  const cover = resolveImageUrl(event.cover_image_url)
  if (cover) return [cover]

  return [getEventFallbackImage(event.category)]
}

export function useHoverSlideshow(
  count: number,
  isActive: boolean,
  onAdvance: () => void,
  initialDelayMs = 700,
  intervalMs = 2200,
) {
  const onAdvanceRef = useRef(onAdvance)

  useEffect(() => {
    onAdvanceRef.current = onAdvance
  }, [onAdvance])

  useEffect(() => {
    if (!isActive || count <= 1) return
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    let intervalId: number | null = null
    const timeoutId = window.setTimeout(() => {
      onAdvanceRef.current()
      intervalId = window.setInterval(() => onAdvanceRef.current(), intervalMs)
    }, initialDelayMs)

    return () => {
      window.clearTimeout(timeoutId)
      if (intervalId !== null) window.clearInterval(intervalId)
    }
  }, [count, isActive, initialDelayMs, intervalMs])
}
