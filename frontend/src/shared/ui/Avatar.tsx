import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { resolveImageUrl } from '../utils/resolveImageUrl'

type AvatarProps = {
  src?: string | null
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xs' | 'responsive'
  fallback?: 'icon' | 'initials'
  className?: string
}

const sizes = {
  xs: 'size-11',
  sm: 'size-10',
  md: 'size-14',
  lg: 'size-20',
  responsive: 'size-10 sm:size-14',
}

const iconSizes = {
  xs: 22,
  sm: 20,
  md: 24,
  lg: 36,
  responsive: 24,
}

export default function Avatar({
  src,
  name = '',
  size = 'md',
  fallback = 'icon',
  className = '',
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const resolvedSrc = resolveImageUrl(src)
  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc)

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()

  return (
    <div
      className={`flex shrink-0 items-center justify-center
        overflow-hidden rounded-full bg-ac-secondary
        text-ac-primary-strong ${sizes[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={name}
          onError={() => setFailedSrc(resolvedSrc ?? null)}
          className="size-full object-cover"
        />
      ) : fallback === 'initials' && initials ? (
        <span className="font-medium" aria-hidden="true">
          {initials}
        </span>
      ) : (
        <UserRound size={iconSizes[size]} aria-hidden="true" />
      )}
    </div>
  )
}
