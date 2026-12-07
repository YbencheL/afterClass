import { useEffect, useRef, useState } from 'react'
import { X, UserRound } from 'lucide-react'
import { getAdminUser } from '../api/admin.api'
import type { AdminUser } from '../types/admin.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import IconButton from '../../../shared/ui/IconButton'
import StatusBadge from '../../../shared/ui/StatusBadge'

type UserDetailsModalProps = {
  userId: string
  onClose: () => void
}

export default function UserDetailsModal({ userId, onClose }: UserDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [user, setUser] = useState<AdminUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const dialog = dialogRef.current

    dialog?.showModal()

    return () => {
      dialog?.close()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadUser() {
      setIsLoading(true)
      setError('')
      setUser(null)

      try {
        const data = await getAdminUser(userId, controller.signal)

        if (!controller.signal.aborted) {
          setUser(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load user details.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadUser()

    return () => controller.abort()
  }, [userId, refreshKey])

  const userDetails = user
    ? [
        {
          label: 'Email address',
          value: user.email,
        },
        {
          label: 'Account ID',
          value: user.id,
        },
        {
          label: 'Joined',
          value: new Date(user.created_at).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }),
        },
        {
          label: 'Authentication',
          value:
            user.oauth_provider === 'google' ? 'Google' : user.oauth_provider || 'Email & password',
        },
        {
          label: 'Two-factor authentication',
          value: user.two_fa_enabled ? 'Enabled' : 'Disabled',
        },
        {
          label: 'Role',
          value: user.role === 'admin' ? 'Administrator' : 'User',
        },
      ]
    : []

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="user-details-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[650px] overflow-y-auto rounded-3xl bg-white p-0 backdrop:bg-black/40"
    >
      <div className="p-5 sm:p-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between border-b border-[#E5DFF3] pb-5">
          <h2 id="user-details-title" className="text-2xl text-[#222222]">
            User details
          </h2>

          <IconButton label="Close user details" onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </IconButton>
        </div>

        {isLoading ? (
          <p className="py-12 text-center text-[#777777]">Loading user details...</p>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-center text-red-600">{error}</p>

            <button
              type="button"
              onClick={() => setRefreshKey((prev) => prev + 1)}
              className="rounded-xl bg-[#D8CFEE] px-5 py-2"
            >
              Try again
            </button>
          </div>
        ) : user ? (
          <>
            <div className="mb-6 flex items-center gap-4">
              {user.avatar_url ? (
                <img
                  src={resolveImageUrl(user.avatar_url)}
                  alt=""
                  className="size-20 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-20 shrink-0 items-center justify-center rounded-full bg-[#EDEAF8]">
                  <UserRound size={36} className="text-[#81719F]" />
                </div>
              )}

              <div className="min-w-0">
                <h3 className="break-words text-xl text-[#222222]">{user.display_name}</h3>

                <p className="break-all text-sm text-[#777777]">@{user.username}</p>

                <StatusBadge
                  variant={user.role === 'admin' ? 'primary' : 'neutral'}
                  className="mt-2"
                >
                  {user.role === 'admin' ? 'Administrator' : 'Regular user'}
                </StatusBadge>
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {userDetails.map((detail) => (
                <div key={detail.label} className="rounded-xl bg-[#F8F7FC] p-4">
                  <dt className="mb-1 text-xs text-[#777777]">{detail.label}</dt>

                  <dd className="break-all text-sm text-[#333333]">{detail.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 rounded-xl bg-[#F8F7FC] p-4">
              <h4 className="mb-2 text-sm text-[#777777]">Biography</h4>

              <p className="whitespace-pre-wrap break-words text-sm text-[#585858]">
                {user.bio || 'No biography provided.'}
              </p>
            </div>
          </>
        ) : null}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#D8CFEE] px-6 py-3 text-sm text-[#504A59] hover:bg-[#C9BDE5]"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  )
}
