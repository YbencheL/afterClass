import { ImageIcon } from 'lucide-react'

// Replace these placeholders with original Figma image exports.
export default function AssetPlaceholder({
  label,
  className = '',
}: {
  label: string
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={`Temporary image placeholder: ${label}`}
      className={`asset-placeholder ${className}`}
    >
      <ImageIcon size={30} strokeWidth={1.2} aria-hidden="true" />
      <span>{label}</span>
      <span className="text-[10px] tracking-wide opacity-75">FIGMA IMAGE PLACEHOLDER</span>
    </div>
  )
}
