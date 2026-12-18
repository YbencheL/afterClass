import { Upload } from 'lucide-react'
import type { LoginResponse } from '../../auth/types/auth.types'
import { useRef, useState } from 'react'
import type { ProfileAction } from './TwoFactorSettings'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

export default function ProfilePicture({
  user,
  pending,
  onAvatarChange,
}: {
  user: LoginResponse
  pending: ProfileAction
  onAvatarChange: (file: File | null) => Promise<void>
}) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null)
  const name = user.display_name || user.username
  const isUploading = pending === 'avatar-upload'
  const resolvedAvatarUrl = resolveImageUrl(user.avatar_url)
  const showAvatar = Boolean(resolvedAvatarUrl && failedAvatarUrl !== resolvedAvatarUrl)

  return (
    <section
      aria-labelledby="profile-picture-title"
      className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-[#d0d0d0] pb-5"
    >
      <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-[#ece9f8] bg-[#e0daf2] text-4xl text-[#59555f] sm:size-36 xl:size-[158px] relative">
        {showAvatar ? (
          <img
            src={resolvedAvatarUrl}
            alt={name}
            onError={() => setFailedAvatarUrl(resolvedAvatarUrl ?? null)}
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true">{name?.charAt(0).toUpperCase() || 'U'}</span>
        )}
        {isUploading && (
          <div
            role="status"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-full bg-white/80"
          >
            <LoadingSpinner size={28} className="text-ac-primary" />

            <p className="text-xs font-medium text-ac-text">Uploading...</p>
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 id="profile-picture-title" className="text-lg xl:text-xl">
            Personal picture
          </h3>
        </div>
        <input
          ref={imageInputRef}
          type="file"
          name="avatar"
          aria-label="Upload profile picture"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          disabled={!!pending}
          onChange={(event) => {
            const file = event.target.files?.[0]

            event.target.value = ''

            if (file) {
              void onAvatarChange(file)
            }
          }}
        />
        <div className="flex flex-wrap gap-2 sm:gap-4">
          <button
            type="button"
            disabled={!!pending}
            onClick={() => imageInputRef.current?.click()}
            className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#e0daf2] px-4 text-[#606060] xl:px-6 xl:text-xl"
          >
            <Upload size={22} aria-hidden="true" />
            {pending === 'avatar-upload' ? 'Uploading...' : 'Replace image'}
          </button>
          <button
            type="button"
            disabled={!!pending || !user.avatar_url}
            onClick={() => void onAvatarChange(null)}
            className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 min-h-12 rounded-xl bg-[#e7e7e7] px-4 text-[#606060] xl:px-6 xl:text-xl"
          >
            {pending === 'avatar-delete' ? 'Removing...' : 'Remove'}
          </button>
        </div>
        <p className="mt-2 text-sm text-[#606060] xl:text-base">
          JPG, PNG, WEBP or GIF, up to 5 MB
        </p>
      </div>
    </section>
  )
}
