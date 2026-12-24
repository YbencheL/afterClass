import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Eye, Search, X } from 'lucide-react'
import { inviteFriend } from '../../friends/api/friends.api'
import type { Friend } from '../../friends/types/friend.types'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { useToast } from '../../../shared/ui/useToast'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

type InviteFriendsModalProps = {
  isOpen: boolean
  onClose: () => void
  eventId: string
  friends: Friend[]
  isFriendsLoading: boolean
  friendsError: string
  canInvite: boolean
}

export default function InviteFriendsModal({
  isOpen,
  onClose,
  eventId,
  friends,
  isFriendsLoading,
  friendsError,
  canInvite,
}: InviteFriendsModalProps) {
  const [search, setSearch] = useState('')
  const [invitedFriendIds, setInvitedFriendIds] = useState<string[]>([])
  const [invitingFriendId, setInvitingFriendId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)
  const { showToast } = useToast()

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && invitingFriendId === null && selectedProfile === null) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, invitingFriendId, selectedProfile, onClose])

  const searchTerm = search.trim().toLowerCase()

  const filteredFriends = friends.filter(
    (friend) =>
      friend.display_name.toLowerCase().includes(searchTerm) ||
      friend.username.toLowerCase().includes(searchTerm),
  )

  async function handleInviteFriend(friendId: string) {
    const friend = friends.find((friend) => friend.id === friendId)

    if (
      !canInvite ||
      !friend ||
      invitingFriendId !== null ||
      friend.already_invited ||
      invitedFriendIds.includes(friendId)
    )
      return
    setInvitingFriendId(friendId)
    setError('')

    try {
      await inviteFriend(friendId, eventId)

      setInvitedFriendIds((previous) => [...previous, friendId])
      showToast({ message: `Invitation sent to ${friend.display_name}.`, variant: 'success' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to invite friend.')
    } finally {
      setInvitingFriendId(null)
    }
  }

  if (!isOpen) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center
      justify-center bg-ac-overlay p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Invite friends"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80dvh] w-full max-w-[600px]
        flex-col overflow-hidden rounded-4xl border-4
        border-ac-surface-elevated bg-ac-background p-4 sm:p-6"
      >
        <div className="flex shrink-0 items-center justify-between">
          <h2 className="text-xl text-ac-text-strong sm:text-2xl">Invite friends</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close invitation modal"
            className="cursor-pointer rounded-full
            p-2 text-ac-muted hover:bg-ac-hover hover:text-ac-text-strong"
          >
            <X size={24} />
          </button>
        </div>

        <p className="mt-2 text-sm text-ac-muted">Invite your friends to join this event.</p>

        <div
          className="my-5 flex shrink-0 items-center gap-3
            rounded-full border border-ac-border
            bg-ac-input px-5 py-3"
        >
          <Search size={20} className="shrink-0 text-ac-primary-strong" />

          <input
            type="text"
            name="invite-friends-search"
            aria-label="Search friends to invite"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..."
            className="w-full min-w-0 bg-transparent text-ac-text placeholder:text-ac-muted outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="mb-3 text-sm text-ac-danger">
            {error}
          </p>
        )}

        {isFriendsLoading ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner size={32} className="text-ac-primary-strong" />
          </div>
        ) : friendsError ? (
          <p className="py-10 text-center text-ac-danger">{friendsError}</p>
        ) : friends.length === 0 ? (
          <p className="py-10 text-center text-ac-muted">No friends available to invite.</p>
        ) : filteredFriends.length === 0 ? (
          <p className="py-10 text-center text-ac-muted">No friends match your search.</p>
        ) : (
          <div className="custom-scrollbar flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
            {filteredFriends.map((friend) => {
              const isInvited = friend.already_invited || invitedFriendIds.includes(friend.id)
              return (
                <div
                  key={friend.id}
                  className="flex shrink-0 items-center gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated p-3 shadow-xs transition-all hover:border-ac-border-strong hover:bg-ac-hover"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProfile({
                        id: friend.id,
                        username: friend.username,
                        display_name: friend.display_name,
                        avatar_url: friend.avatar_url,
                        bio: friend.bio,
                        created_at: friend.created_at,
                        is_online: friend.is_online,
                        roleLabel: 'Friend',
                      })
                    }
                    aria-label={`View ${friend.display_name}'s profile`}
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                  >
                    <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                      <Avatar
                        src={friend.avatar_url}
                        name={friend.display_name}
                        size="responsive"
                      />

                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Eye size={18} />
                      </span>

                      <span
                        className={`absolute bottom-0 right-0 z-10 size-3.5 rounded-full border-2 border-ac-surface-elevated ${
                          friend.is_online ? 'bg-green-500' : 'bg-gray-400'
                        }`}
                        title={friend.is_online ? 'Online' : 'Offline'}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-ac-text-strong transition-colors group-hover:text-ac-primary-strong sm:text-base">
                          {friend.display_name}
                        </p>
                        <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                          View profile
                        </span>
                      </div>

                      <p className="truncate text-xs text-ac-muted sm:text-sm">
                        @{friend.username}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInviteFriend(friend.id)}
                    disabled={!canInvite || isInvited || invitingFriendId !== null}
                    className="ml-auto shrink-0 cursor-pointer rounded-xl
              bg-ac-secondary px-4 py-2 text-sm text-ac-text-strong
              transition-colors hover:bg-ac-secondary-hover
              disabled:cursor-not-allowed disabled:opacity-50
              sm:px-5 sm:py-3"
                  >
                    {isInvited
                      ? 'Invited'
                      : invitingFriendId === friend.id
                        ? 'Inviting...'
                        : 'Invite'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </div>,
    document.body,
  )
}
