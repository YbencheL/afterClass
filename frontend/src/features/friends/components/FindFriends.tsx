import { useState } from 'react'
import type { FormEvent } from 'react'
import { Search, UserRound } from 'lucide-react'
import { findUserByUsername } from '../api/friends.api'
import type { PublicUser, Friend } from '../types/friend.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

type FindFriendsProps = {
  friends: Friend[]
  currentUserId: string | undefined
  isFriendsReady: boolean
  onAddFriend: (userId: string) => Promise<void>
}

export default function FindFriends({
  friends,
  currentUserId,
  isFriendsReady,
  onAddFriend,
}: FindFriendsProps) {
  const [username, setUsername] = useState('')
  const [foundUser, setFoundUser] = useState<PublicUser | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [actionError, setActionError] = useState('')

  const isSelf = foundUser?.id === currentUserId

  const isFriend = friends.some((friend) => friend.id === foundUser?.id)

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!username.trim() || isSearching) return

    setIsSearching(true)
    setError('')
    setFoundUser(null)

    try {
      const user = await findUserByUsername(username)
      setFoundUser(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find user.')
    } finally {
      setIsSearching(false)
    }
  }

  async function handleAddFriend() {
    if (!foundUser || !currentUserId || isSelf || isFriend || isAdding || !isFriendsReady) return

    setIsAdding(true)
    setActionError('')

    try {
      await onAddFriend(foundUser.id)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add friend.')
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <form onSubmit={handleSearch} className="my-5 flex shrink-0 gap-2">
        <div
          className="flex min-w-0 flex-1 items-center gap-3
        rounded-full border border-[#E0D9EE]
        bg-white px-5 py-3"
        >
          <Search size={20} className="shrink-0 text-[#9281C4]" />

          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter a username..."
            className="w-full min-w-0 bg-transparent outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={!username.trim() || isSearching || isAdding}
          className="cursor-pointer rounded-full
          bg-[#DCD3F1] px-5 py-3 text-[#585858]
          transition-colors hover:bg-[#D0C4EB]
          disabled:cursor-not-allowed disabled:opacity-50"
        >
          Search
        </button>
      </form>
      {actionError && (
        <p role="alert" className="mb-3 text-sm text-red-500">
          {actionError}
        </p>
      )}

      {/* Search result */}
      {isSearching ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size={32} className="text-[#9281C4]" />{' '}
        </div>
      ) : error ? (
        <p className="py-10 text-center text-red-500">{error}</p>
      ) : foundUser ? (
        <div
          className="flex items-center gap-3 rounded-2xl
    bg-white p-3"
        >
          {foundUser.avatar_url ? (
            <img
              src={resolveImageUrl(foundUser.avatar_url)}
              alt={foundUser.display_name}
              className="size-10 rounded-full object-cover sm:size-14"
            />
          ) : (
            <div
              className="flex size-10 items-center justify-center
        rounded-full bg-[#E8E3F5] sm:size-14"
            >
              <UserRound size={24} className="text-[#81719F]" />
            </div>
          )}

          <div className="min-w-0">
            <p className="truncate text-sm sm:text-lg">{foundUser.display_name}</p>

            <p className="truncate text-sm text-[#777777]">@{foundUser.username}</p>
          </div>
          <button
            type="button"
            onClick={handleAddFriend}
            disabled={isSelf || isFriend || isAdding || !currentUserId || !isFriendsReady}
            className="ml-auto shrink-0 cursor-pointer rounded-xl
            border border-[#D8CDED] bg-[#E8E3F5]
            px-3 py-2 text-sm text-[#585858]
            transition-colors hover:bg-[#DCD3F1]
            disabled:cursor-not-allowed disabled:opacity-50
            sm:px-5 sm:py-3"
          >
            {isSelf ? 'You' : isFriend ? 'Added' : isAdding ? 'Adding...' : 'Add friend'}
          </button>
        </div>
      ) : (
        <p className="py-10 text-center text-[#777777]">
          Search for someone using their exact username.
        </p>
      )}
    </div>
  )
}
