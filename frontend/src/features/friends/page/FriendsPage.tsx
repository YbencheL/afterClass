import { useEffect, useState } from 'react'
import { listFriends, removeFriend } from '../api/friends.api'
import type { Friend } from '../types/friend.types'
import { UserRound, LoaderCircle, Search } from 'lucide-react'

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadFriends() {
      try {
        const data = await listFriends(controller.signal)

        if (!controller.signal.aborted) {
          setFriends(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load friends.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadFriends()

    return () => controller.abort()
  }, [])

  async function handleRemoveFriend(friend: Friend) {
    if (removingFriendId !== null) return

    const confirmed = window.confirm(
      `Are you sure you want to remove ${friend.display_name} from your friends?`,
    )

    if (!confirmed) return

    setRemovingFriendId(friend.id)
    setActionError('')

    try {
      await removeFriend(friend.id)

      setFriends((previous) => previous.filter((item) => item.id !== friend.id))
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove friend.')
    } finally {
      setRemovingFriendId(null)
    }
  }

  const searchTerm = search.trim().toLowerCase()

  const filteredFriends = friends.filter(
    (friend) =>
      friend.display_name.toLowerCase().includes(searchTerm) ||
      friend.username.toLowerCase().includes(searchTerm),
  )

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-24">
      <h1 className="text-2xl">Friend zone ({friends.length})</h1>
      <div
        className="my-5 flex max-w-sm items-center gap-3
  rounded-full border border-[#E0D9EE] bg-white px-5 py-3"
      >
        <Search size={20} className="text-[#9281C4]" />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search friends..."
          className="w-full bg-transparent outline-none"
        />
      </div>
      {actionError && (
        <p role="alert" className="my-3 text-sm text-red-500">
          {actionError}
        </p>
      )}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <LoaderCircle size={32} className="animate-spin text-[#9281C4]" />
        </div>
      ) : error ? (
        <p className="py-10 text-center text-red-500">{error}</p>
      ) : friends.length === 0 ? (
        <p className="py-10 text-center text-[#777777]">You don't have any friends yet.</p>
      ) : filteredFriends.length === 0 ? (
        <p className="py-10 text-center text-[#777777]">No friends match your search.</p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {filteredFriends.map((friend) => (
            <div
              key={friend.id}
              className="flex items-center gap-4
              rounded-2xl bg-[#F6F4FB] p-4"
            >
              {friend.avatar_url ? (
                <img
                  src={friend.avatar_url}
                  alt={friend.display_name}
                  className="size-14 rounded-full object-cover"
                />
              ) : (
                <div
                  className="flex size-14 items-center
                justify-center rounded-full bg-[#E8E3F5]"
                >
                  <UserRound size={24} className="text-[#81719F]" />
                </div>
              )}

              <div>
                <p>{friend.display_name}</p>
                <p className="text-sm text-[#777777]">@{friend.username}</p>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveFriend(friend)}
                disabled={removingFriendId !== null}
                className="ml-auto cursor-pointer rounded-xl
                border border-[#F5B9C0] bg-[#FDF1F1]
                px-5 py-3 text-[#585858]
                transition-colors hover:bg-[#FBE5E7]
                disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removingFriendId === friend.id ? 'Removing...' : 'Remove'}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}
