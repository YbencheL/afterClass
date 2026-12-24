import { useEffect, useRef } from 'react'
import { X, CalendarDays, MessageCircle, UserCheck } from 'lucide-react'
import { useNavigate } from 'react-router'
import Avatar from '../../../shared/ui/Avatar'
import type { Friend } from '../types/friend.types'

type FriendProfileModalProps = {
  friend: Friend
  onClose: () => void
}

export default function FriendProfileModal({ friend, onClose }: FriendProfileModalProps) {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    dialog.showModal()

    return () => dialog.close()
  }, [])

  const memberSince = new Date(friend.created_at).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="friend-profile-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed m-auto w-[90%] max-w-md rounded-3xl
        border border-ac-border bg-ac-surface-elevated p-0
        text-ac-text shadow-xl backdrop:bg-ac-overlay
        backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 id="friend-profile-title" className="text-lg font-semibold">
            Friend profile
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close friend profile"
            className="cursor-pointer text-ac-muted hover:text-ac-text"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <Avatar src={friend.avatar_url} name={friend.display_name} size="responsive" />

          <h3 className="text-xl font-semibold">{friend.display_name}</h3>

          <p className="text-sm text-ac-muted">@{friend.username}</p>

          <div className="flex items-center gap-2 text-sm">
            <span
              className={`size-2.5 rounded-full ${
                friend.is_online ? 'bg-green-500' : 'bg-gray-400'
              }`}
            />

            {friend.is_online ? 'Online' : 'Offline'}
          </div>
        </div>

        <div className="my-5 border-t border-ac-border" />

        <div>
          <h3 className="mb-2 font-medium">Biography</h3>

          <p className="whitespace-pre-wrap wrap-break-word text-sm text-ac-muted">
            {friend.bio?.trim() || 'No biography provided.'}
          </p>
        </div>

        <div className="my-5 border-t border-ac-border" />

        <div className="flex items-center gap-3">
          <CalendarDays size={22} className="text-ac-primary" />

          <div>
            <p className="text-xs text-ac-muted">Member since</p>
            <p className="text-sm">{memberSince}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2">
          <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ac-secondary p-3 text-sm">
            <UserCheck size={20} />
            Friends
          </div>
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate(`/messages/${friend.id}`)
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-ac-primary-strong px-4 py-3 text-sm font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover"
          >
            <MessageCircle size={18} />
            Message
          </button>
        </div>
      </div>
    </dialog>
  )
}
