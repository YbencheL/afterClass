import { useEffect, useRef, useState } from 'react'
import { CalendarDays, UserCheck, UserPlus, X } from 'lucide-react'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { addFriend, findUserByUsername, listFriends } from '../../friends/api/friends.api'
import { useAuth } from '../../auth/hooks/useAuth'

export type ProfilePreviewUser = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio?: string | null
  created_at?: string
  is_online?: boolean
  roleLabel?: string
}

type UserProfileModalProps = {
  user: ProfilePreviewUser
  onClose: () => void
}

export default function UserProfileModal({ user, onClose }: UserProfileModalProps) {
  const { user: currentUser } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const isSelf = currentUser?.id === user.id

  const [profile, setProfile] = useState<ProfilePreviewUser>(user)
  const [isLoadingProfile, setIsLoadingProfile] = useState(
    user.bio === undefined || user.created_at === undefined,
  )
  const [profileError, setProfileError] = useState('')

  const [isFriend, setIsFriend] = useState(false)
  const [isCheckingFriend, setIsCheckingFriend] = useState(!isSelf && Boolean(currentUser))
  const [isAddingFriend, setIsAddingFriend] = useState(false)
  const [friendError, setFriendError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    dialog.showModal()
    return () => dialog.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadProfile() {
      try {
        const fresh = await findUserByUsername(user.username, controller.signal)
        if (!controller.signal.aborted) {
          setProfile((prev) => ({
            ...prev,
            ...fresh,
          }))
          setProfileError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setProfileError(
            err instanceof Error ? err.message : 'Could not load full profile details.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingProfile(false)
        }
      }
    }

    void loadProfile()
    return () => controller.abort()
  }, [user.username])

  useEffect(() => {
    if (isSelf || !currentUser) return

    const controller = new AbortController()

    async function checkFriendship() {
      try {
        const friends = await listFriends(controller.signal)
        if (!controller.signal.aborted) {
          setIsFriend(friends.some((friend) => friend.id === user.id))
        }
      } catch {
        // Ignore friendship lookup failures so the profile still renders cleanly.
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingFriend(false)
        }
      }
    }

    void checkFriendship()
    return () => controller.abort()
  }, [isSelf, currentUser, user.id])

  async function handleAddFriend() {
    if (isAddingFriend || isFriend || isSelf) return

    setIsAddingFriend(true)
    setFriendError('')

    try {
      await addFriend(profile.id)
      setIsFriend(true)
    } catch (err) {
      setFriendError(err instanceof Error ? err.message : 'Failed to add friend.')
    } finally {
      setIsAddingFriend(false)
    }
  }

  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="user-profile-modal-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed m-auto w-[90%] max-w-md rounded-3xl
        border border-ac-border bg-ac-surface p-0
        text-ac-text shadow-xl backdrop:bg-black/30
        backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 id="user-profile-modal-title" className="text-lg font-semibold">
            {isSelf ? 'Your profile' : 'Member profile'}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="cursor-pointer rounded-full p-1 text-ac-muted transition-colors hover:bg-ac-secondary hover:text-ac-text"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 text-center">
          <Avatar src={profile.avatar_url} name={profile.display_name} size="responsive" />

          <h3 className="text-xl font-semibold">{profile.display_name}</h3>

          <p className="text-sm text-ac-muted">@{profile.username}</p>

          <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
            {profile.roleLabel && (
              <span className="rounded-full bg-ac-secondary px-3 py-0.5 text-xs font-medium text-[#584189]">
                {profile.roleLabel}
              </span>
            )}

            {profile.is_online !== undefined && (
              <span className="inline-flex items-center gap-1.5 text-xs text-ac-muted">
                <span
                  className={`size-2.5 rounded-full ${
                    profile.is_online ? 'bg-green-500' : 'bg-gray-400'
                  }`}
                />
                {profile.is_online ? 'Online' : 'Offline'}
              </span>
            )}
          </div>
        </div>

        <div className="my-5 border-t border-ac-border" />

        <div>
          <h3 className="mb-2 font-medium">Biography</h3>

          {isLoadingProfile ? (
            <div className="flex items-center gap-2 text-sm text-ac-muted">
              <LoadingSpinner size={16} />
              <span>Loading profile…</span>
            </div>
          ) : (
            <p className="whitespace-pre-wrap wrap-break-word text-sm text-ac-muted">
              {profile.bio?.trim() || 'No biography provided.'}
            </p>
          )}

          {profileError && !profile.created_at && (
            <p className="mt-2 text-xs text-ac-muted">{profileError}</p>
          )}
        </div>

        {memberSince && (
          <>
            <div className="my-5 border-t border-ac-border" />

            <div className="flex items-center gap-3">
              <CalendarDays size={22} className="shrink-0 text-ac-primary" />

              <div>
                <p className="text-xs text-ac-muted">Member since</p>
                <p className="text-sm">{memberSince}</p>
              </div>
            </div>
          </>
        )}

        {!isSelf && currentUser && (
          <div className="mt-6">
            {friendError && (
              <p role="alert" className="mb-2 text-center text-xs text-red-500">
                {friendError}
              </p>
            )}

            {isFriend ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-ac-secondary p-3 text-sm font-medium text-[#4a3a6b]">
                <UserCheck size={18} />
                Friends
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddFriend}
                disabled={isCheckingFriend || isAddingFriend}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#908AE0] p-3 text-sm font-medium text-white transition-colors hover:bg-[#7d76d6] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isAddingFriend ? (
                  <LoadingSpinner size={18} />
                ) : (
                  <UserPlus size={18} />
                )}
                {isCheckingFriend
                  ? 'Checking status…'
                  : isAddingFriend
                    ? 'Adding friend…'
                    : 'Add friend'}
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}
