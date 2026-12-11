import { LoaderCircle } from 'lucide-react'

type LoadingSpinnerProps = {
  size?: number
  className?: string
}

export default function LoadingSpinner({ size = 20, className = '' }: LoadingSpinnerProps) {
  return <LoaderCircle size={size} className={`animate-spin ${className}`} aria-hidden="true" />
}
