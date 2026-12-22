import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  Award,
  CalendarDays,
  Check,
  Clock,
  Flag,
  MessageCircle,
  Star,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import {
  acceptFriendRequest,
  addFriend,
  declineFriendRequest,
  findUserByUsername,
  getFriendshipStatus,
} from '../../friends/api/friends.api'
import type { FriendshipStatus, PublicUserStats } from '../../friends/types/friend.types'
import { useAuth } from '../../auth/hooks/useAuth'
import ReportModal from '../../events/components/ReportModal'

export type ProfilePreviewUser = {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  bio?: string | null
  created_at?: string
  is_online?: boolean
  friendship_status?: FriendshipStatus
  roleLabel?: string
  stats?: PublicUserStats
  badges?: string[]
}

type UserProfileModalProps = {
  user: ProfilePreviewUser
  onClose: () => void
  onFriendshipChange?: () => void
}

export default function UserProfileModal({
  user,
  onClose,
  onFriendshipChange,
}: UserProfileModalProps) {
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const isSelf = currentUser?.id === user.id
  const [isReportOpen, setIsReportOpen] = useState(false)

  const [profile, setProfile] = useState<ProfilePreviewUser>(user)
  const [isLoadingProfile, setIsLoadingProfile] = useState(
    user.bio === undefined || user.created_at === undefined,
  )
  const [profileError, setProfileError] = useState('')

  const [friendshipStatus, setFriendshipStatus] = useState<FriendshipStatus>(
    isSelf ? 'self' : (user.friendship_status ?? 'none'),
  )
  const [isCheckingFriend, setIsCheckingFriend] = useState(
    !isSelf && Boolean(currentUser) && user.friendship_status === undefined,
  )
  const [isUpdatingFriend, setIsUpdatingFriend] = useState(false)
  const [friendError, setFriendError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isReportOpen) {
      if (dialog.open) dialog.close()
      return
    }

    if (!dialog.open) dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [isReportOpen])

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
          if (!isSelf && fresh.friendship_status) {
            setFriendshipStatus(fresh.friendship_status)
            setIsCheckingFriend(false)
          }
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
  }, [user.username, isSelf])

  useEffect(() => {
    if (isSelf || !currentUser || user.friendship_status !== undefined) return

    const controller = new AbortController()

    async function checkFriendship() {
      try {
        const status = await getFriendshipStatus(user.id, controller.signal)
        if (!controller.signal.aborted) {
          setFriendshipStatus(status)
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
  }, [isSelf, currentUser, user.id, user.friendship_status])

  async function handleSendRequest() {
    if (isUpdatingFriend || isSelf) return

    setIsUpdatingFriend(true)
    setFriendError('')

    try {
      const res = await addFriend(profile.id)
      setFriendshipStatus(res.friendship_status ?? 'pending_sent')
      onFriendshipChange?.()
    } catch (err) {
      setFriendError(err instanceof Error ? err.message : 'Failed to send friend request.')
    } finally {
      setIsUpdatingFriend(false)
    }
  }

  async function handleAcceptRequest() {
    if (isUpdatingFriend || isSelf) return

    setIsUpdatingFriend(true)
    setFriendError('')

    try {
      await acceptFriendRequest(profile.id)
      setFriendshipStatus('friends')
      onFriendshipChange?.()
    } catch (err) {
      setFriendError(err instanceof Error ? err.message : 'Failed to accept friend request.')
    } finally {
      setIsUpdatingFriend(false)
    }
  }

  async function handleDeclineOrCancel() {
    if (isUpdatingFriend || isSelf) return

    setIsUpdatingFriend(true)
    setFriendError('')

    try {
      await declineFriendRequest(profile.id)
      setFriendshipStatus('none')
      onFriendshipChange?.()
    } catch (err) {
      setFriendError(err instanceof Error ? err.message : 'Failed to update friend request.')
    } finally {
      setIsUpdatingFriend(false)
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

            {profile.badges?.slice(0, 3).map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1 rounded-full border border-[#d6c9f4] bg-[#f4f0fc] px-2.5 py-0.5 text-[11px] font-medium text-[#4a3285]"
              >
                <Award size={11} aria-hidden="true" />
                {badge}
              </span>
            ))}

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

          {profile.stats && (
            <div className="mt-3 grid w-full grid-cols-3 gap-2 rounded-2xl border border-[#ece6f7] bg-[#f8f6fd] p-3 text-center">
              <div>
                <p className="text-base font-semibold text-[#2d263d] tabular-nums">
                  {profile.stats.events_hosted}
                </p>
                <p className="text-[11px] text-ac-muted">Hosted</p>
              </div>
              <div>
                <p className="text-base font-semibold text-[#2d263d] tabular-nums">
                  {profile.stats.events_attended}
                </p>
                <p className="text-[11px] text-ac-muted">Attended</p>
              </div>
              <div>
                <p className="inline-flex items-center justify-center gap-1 text-base font-semibold text-[#2d263d] tabular-nums">
                  {profile.stats.average_rating !== null ? (
                    <>
                      <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                      {profile.stats.average_rating}
                    </>
                  ) : (
                    '—'
                  )}
                </p>
                <p className="text-[11px] text-ac-muted">Host rating</p>
              </div>
            </div>
          )}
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

            <div className="flex flex-wrap items-center gap-2">
              {friendshipStatus === 'friends' ? (
                <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ac-secondary p-3 text-sm font-medium text-[#4a3a6b]">
                  <UserCheck size={18} />
                  Friends
                </div>
              ) : friendshipStatus === 'pending_sent' ? (
                <button
                  type="button"
                  onClick={() => void handleDeclineOrCancel()}
                  disabled={isCheckingFriend || isUpdatingFriend}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DFD8F0] bg-[#F7F4FC] p-3 text-sm font-medium text-[#5B4A84] transition-colors hover:bg-[#EDE6FA] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUpdatingFriend ? <LoadingSpinner size={18} /> : <Clock size={18} />}
                  {isUpdatingFriend ? 'Cancelling…' : 'Cancel request'}
                </button>
              ) : friendshipStatus === 'pending_received' ? (
                <div className="flex flex-1 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleAcceptRequest()}
                    disabled={isUpdatingFriend}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#4d8b5d] p-3 text-sm font-medium text-white transition-colors hover:bg-[#3f754d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Check size={17} />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeclineOrCancel()}
                    disabled={isUpdatingFriend}
                    aria-label="Decline friend request"
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#F5B9C0] bg-[#FDF1F1] text-[#A94C55] transition-colors hover:bg-[#FBE5E7] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <X size={18} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSendRequest()}
                  disabled={isCheckingFriend || isUpdatingFriend}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D8CDED] bg-[#E8E3F5] p-3 text-sm font-medium text-[#442477] transition-colors hover:bg-[#DCD3F1] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isUpdatingFriend ? <LoadingSpinner size={18} /> : <UserPlus size={18} />}
                  {isCheckingFriend
                    ? 'Checking…'
                    : isUpdatingFriend
                      ? 'Sending…'
                      : 'Add friend'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose()
                  navigate(`/messages/${profile.id}`)
                }}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#908AE0] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#7d76d6]"
              >
                <MessageCircle size={18} />
                Message
              </button>
            </div>

            {!isCheckingFriend && friendshipStatus !== 'friends' && (
              <p className="mt-2 text-center text-[11px] text-ac-muted">
                Not friends yet — messages appear in their Requests inbox.
              </p>
            )}

            <button
              type="button"
              onClick={() => setIsReportOpen(true)}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs text-[#a94c55] transition-colors hover:bg-[#fdf1f1]"
            >
              <Flag size={13} aria-hidden="true" />
              Report user
            </button>
          </div>
        )}
      </div>

      <ReportModal
        isOpen={isReportOpen}
        targetType="user"
        targetId={profile.id}
        targetLabel={`${profile.display_name} (@${profile.username})`}
        onClose={() => setIsReportOpen(false)}
      />
    </dialog>
  )
}
