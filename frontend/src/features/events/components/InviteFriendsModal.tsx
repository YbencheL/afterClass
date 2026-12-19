import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Search, X, UserRound } from 'lucide-react'
import { inviteFriend } from '../../friends/api/friends.api'
import type { Friend } from '../../friends/types/friend.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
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
      justify-center bg-black/30 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Invite friends"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80dvh] w-full max-w-[600px]
        flex-col overflow-hidden rounded-4xl border-4
        border-white bg-[#eeebf8] p-4 sm:p-6"
      >
        <div className="flex shrink-0 items-center justify-between">
          <h2 className="text-xl sm:text-2xl">Invite friends</h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close invitation modal"
            className="cursor-pointer rounded-full
            p-2 hover:bg-[#E0D9EE]"
          >
            <X size={24} />
          </button>
        </div>

        <p className="mt-2 text-sm text-[#777777]">Invite your friends to join this event.</p>

        <div
          className="my-5 flex shrink-0 items-center gap-3
            rounded-full border border-[#E0D9EE]
            bg-white px-5 py-3"
        >
          <Search size={20} className="shrink-0 text-[#9281C4]" />

          <input
            type="text"
            name="invite-friends-search"
            aria-label="Search friends to invite"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends..."
            className="w-full min-w-0 bg-transparent outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="mb-3 text-sm text-red-500">
            {error}
          </p>
        )}

        {isFriendsLoading ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner size={32} className=" text-[#9281C4]" />
          </div>
        ) : friendsError ? (
          <p className="py-10 text-center text-red-500">{friendsError}</p>
        ) : friends.length === 0 ? (
          <p className="py-10 text-center text-[#777777]">No friends available to invite.</p>
        ) : filteredFriends.length === 0 ? (
          <p className="py-10 text-center text-[#777777]">No friends match your search.</p>
        ) : (
          <div className="custom-scrollbar flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
            {filteredFriends.map((friend) => {
              const isInvited = friend.already_invited || invitedFriendIds.includes(friend.id)
              return (
                <div
                  key={friend.id}
                  className="flex shrink-0 items-center gap-3
            rounded-2xl bg-white p-3"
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
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-xl p-1 -m-1 text-left transition-colors hover:bg-[#f5f3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                  >
                    {friend.avatar_url ? (
                      <img
                        src={resolveImageUrl(friend.avatar_url)}
                        alt={friend.display_name}
                        className="size-10 shrink-0 rounded-full object-cover ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4] sm:size-14"
                      />
                    ) : (
                      <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E8E3F5] ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4] sm:size-14"
                      >
                        <UserRound size={24} className="text-[#81719F]" />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm group-hover:text-[#584189] group-hover:underline sm:text-lg">
                        {friend.display_name}
                      </p>

                      <p className="truncate text-xs text-[#777777] sm:text-sm">
                        @{friend.username}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleInviteFriend(friend.id)}
                    disabled={!canInvite || isInvited || invitingFriendId !== null}
                    className="ml-auto shrink-0 cursor-pointer rounded-xl
              bg-[#E8E3F5] px-4 py-2 text-sm text-[#585858]
              transition-colors hover:bg-[#DED7EF]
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
