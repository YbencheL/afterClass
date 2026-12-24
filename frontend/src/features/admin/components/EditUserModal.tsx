import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { updateAdminUser } from '../api/admin.api'
import type { AdminUser, UpdateAdminUserRequest } from '../types/admin.types'
import type { UserRole } from '../../auth/types/auth.types'
import Textarea from '../../../shared/ui/Textarea'
import Select from '../../../shared/ui/Select'
import Alert from '../../../shared/ui/Alert'

type EditUserModalProps = {
  user: AdminUser
  currentUserId: string
  onClose: () => void
  onUpdated: (user: AdminUser) => void
}

export default function EditUserModal({
  user,
  currentUserId,
  onClose,
  onUpdated,
}: EditUserModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [username, setUsername] = useState(user.username)
  const [displayName, setDisplayName] = useState(user.display_name)
  const [bio, setBio] = useState(user.bio ?? '')
  const [role, setRole] = useState<UserRole>(user.role)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isOwnAccount = user.id === currentUserId

  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => {
      dialog?.close()
    }
  }, [])

  const payload: UpdateAdminUserRequest = {}

  if (username.trim() !== user.username) {
    payload.username = username.trim()
  }

  if (displayName.trim() !== user.display_name) {
    payload.display_name = displayName.trim()
  }

  if (bio !== (user.bio ?? '')) {
    payload.bio = bio
  }

  if (!isOwnAccount && role !== user.role) {
    payload.role = role
  }

  const hasChanges = Object.keys(payload).length > 0

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSubmitting || !hasChanges) return

    setError('')

    const trimmedUsername = username.trim()
    const trimmedDisplayName = displayName.trim()

    if (!/^[A-Za-z0-9_]{3,30}$/.test(trimmedUsername)) {
      setError('Username must contain 3-30 letters, numbers or underscores.')
      return
    }

    if (trimmedDisplayName.length < 2 || trimmedDisplayName.length > 100) {
      setError('Display name must contain 2-100 characters.')
      return
    }

    if (bio.length > 500) {
      setError('Biography cannot exceed 500 characters.')
      return
    }

    setIsSubmitting(true)

    try {
      const updatedUser = await updateAdminUser(user.id, payload)

      onUpdated(updatedUser)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-ac-border bg-ac-input px-4 py-3 text-sm text-ac-text outline-none focus:border-ac-primary-strong disabled:opacity-60'

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-user-title"
      onCancel={(event) => {
        event.preventDefault()

        if (!isSubmitting) onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose()
        }
      }}
      className="custom-scrollbar m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[550px] overflow-y-auto rounded-3xl border border-ac-border bg-ac-surface-elevated p-0 text-ac-text shadow-xl backdrop:bg-ac-overlay backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between border-b border-ac-border pb-5">
          <h2 id="edit-user-title" className="text-2xl text-ac-text-strong">
            Edit user
          </h2>

          <button
            type="button"
            aria-label="Close edit user"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-full p-2 text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={22} />
          </button>
        </div>

        {/* Account information */}
        <div className="mb-6 rounded-xl border border-ac-border bg-ac-surface p-4">
          <p className="text-ac-text-strong">{user.display_name}</p>

          <p className="break-all text-sm text-ac-muted">{user.email}</p>
        </div>

        {/* Editable fields */}
        <fieldset disabled={isSubmitting} className="flex flex-col gap-5">
          <label className="flex flex-col gap-2 text-sm text-ac-text">
            Username
            <input
              type="text"
              name="username"
              autoComplete="off"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={30}
              required
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-ac-text">
            Display name
            <input
              type="text"
              name="display-name"
              value={displayName}
              autoComplete="off"
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={100}
              required
              className={inputClass}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-ac-text">
            Biography
            <Textarea
              value={bio}
              name="bio"
              autoComplete="off"
              onChange={(event) => setBio(event.target.value)}
              maxLength={500}
              rows={4}
              className="resize-none"
            />
            <span className="text-right text-xs text-ac-muted">{bio.length}/500</span>
          </label>

          <label className="flex flex-col gap-2 text-sm text-ac-text">
            Role
            <Select
              name="role"
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              disabled={isOwnAccount}
            >
              <option value="user">Regular user</option>
              <option value="admin">Administrator</option>
            </Select>
            {isOwnAccount && (
              <span className="text-xs text-ac-muted">You cannot change your own role here.</span>
            )}
          </label>

          {!isOwnAccount && role !== user.role && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
              {role === 'admin'
                ? 'This user will receive administrator permissions.'
                : 'This user will lose administrator permissions.'}
            </p>
          )}
        </fieldset>

        {/* Error message */}
        {error && (
          <Alert variant="error" className="mt-4">
            {error}
          </Alert>
        )}

        {/* Footer */}
        <div className="mt-6 flex justify-end gap-3 border-t border-ac-border pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-xl border border-ac-border-strong px-5 py-3 text-sm text-ac-text transition-colors hover:bg-ac-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting || !hasChanges}
            className="cursor-pointer rounded-xl bg-ac-primary-strong px-5 py-3 text-sm font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
