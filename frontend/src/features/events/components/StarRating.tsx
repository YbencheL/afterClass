import { Star } from 'lucide-react'

type StarRatingProps = {
  value: number
  onChange?: (value: number) => void
  disabled?: boolean
  size?: number
}

export default function StarRating({
  value,
  onChange,
  disabled = false,
  size = 24,
}: StarRatingProps) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`Rating: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= value

        const icon = (
          <Star
            size={size}
            fill={isFilled ? 'currentColor' : 'none'}
            className={isFilled ? 'text-yellow-500' : 'text-ac-border-strong'}
            aria-hidden="true"
          />
        )

        return onChange ? (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5`}
            aria-pressed={value === star}
            className="cursor-pointer transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {icon}
          </button>
        ) : (
          <span key={star}>{icon}</span>
        )
      })}
    </div>
  )
}
