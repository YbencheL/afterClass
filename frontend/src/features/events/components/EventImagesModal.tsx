import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

type EventImagesModalProps = {
  isOpen: boolean
  title: string
  images: string[]
  fallbackImage: string
  initialIndex?: number
  onClose: () => void
}

export default function EventImagesModal({
  isOpen,
  title,
  images,
  fallbackImage,
  initialIndex = 0,
  onClose,
}: EventImagesModalProps) {
  if (!isOpen || images.length === 0) return null

  return (
    <EventImagesLightbox
      key={`${title}-${initialIndex}`}
      title={title}
      images={images}
      fallbackImage={fallbackImage}
      initialIndex={initialIndex}
      onClose={onClose}
    />
  )
}

function EventImagesLightbox({
  title,
  images,
  fallbackImage,
  initialIndex,
  onClose,
}: Omit<EventImagesModalProps, 'isOpen'>) {
  const safeInitial = Math.min(Math.max(0, initialIndex ?? 0), images.length - 1)
  const [activeIndex, setActiveIndex] = useState(safeInitial)
  const [failedUrls, setFailedUrls] = useState<string[]>([])

  const hasMultiple = images.length > 1

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      } else if (hasMultiple && event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % images.length)
      } else if (hasMultiple && event.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [hasMultiple, images.length, onClose])

  function resolveSrc(url: string) {
    return failedUrls.includes(url) ? fallbackImage : url
  }

  function handleImgError(url: string) {
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]))
  }

  function showPrev() {
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  function showNext() {
    setActiveIndex((prev) => (prev + 1) % images.length)
  }

  const activeUrl = images[activeIndex]

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photos`}
      onClick={(e) => {
        e.stopPropagation()
        onClose()
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#181622]/85 p-4 backdrop-blur-md sm:p-6"
    >
      {/* Header */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mb-3 flex w-full max-w-4xl items-center justify-between gap-3 text-white"
      >
        <div className="min-w-0">
          <h2 className="truncate text-base font-medium sm:text-lg">{title}</h2>
          <p className="text-xs text-white/70 tabular-nums">
            Photo {activeIndex + 1} of {images.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close image gallery"
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <X size={20} />
        </button>
      </div>

      {/* Main image stage */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-4xl flex-1 items-center justify-center overflow-hidden rounded-3xl border border-white/15 bg-black/40"
      >
        <img
          src={resolveSrc(activeUrl)}
          alt={`${title} — photo ${activeIndex + 1}`}
          onError={() => handleImgError(activeUrl)}
          className="max-h-[68dvh] w-full object-contain select-none"
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={showPrev}
              aria-label="Previous photo"
              className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#2c2540] shadow-lg transition-all hover:scale-105 hover:bg-white sm:left-4"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              onClick={showNext}
              aria-label="Next photo"
              className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-[#2c2540] shadow-lg transition-all hover:scale-105 hover:bg-white sm:right-4"
            >
              <ChevronRight size={22} />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      {hasMultiple && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="custom-scrollbar mt-4 flex max-w-4xl items-center gap-2.5 overflow-x-auto px-1 pb-1"
        >
          {images.map((url, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={`${url}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`View photo ${index + 1}`}
                aria-current={isActive}
                className={`relative h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all sm:h-16 sm:w-24 ${
                  isActive
                    ? 'scale-105 border-ac-primary ring-2 ring-ac-primary/50'
                    : 'border-white/20 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={resolveSrc(url)}
                  alt=""
                  onError={() => handleImgError(url)}
                  className="size-full object-cover"
                />
              </button>
            )
          })}
        </div>
      )}
    </div>,
    document.body,
  )
}
