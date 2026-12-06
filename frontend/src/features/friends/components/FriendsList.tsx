import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { Friend } from '../types/friend.types'
import { UserRound } from 'lucide-react'

type FriendsListProps = {
  friends: Friend[]
  filteredFriends: Friend[]
  isLoading: boolean
  error: string
  removingFriendId: string | null
  onRemoveFriend: (friend: Friend) => Promise<void>
}

export default function FriendsList({
  friends,
  filteredFriends,
  isLoading,
  error,
  removingFriendId,
  onRemoveFriend,
}: FriendsListProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        className="grid shrink-0 grid-cols-[40px_minmax(0,1fr)_110px]
        items-center gap-3 px-3 py-3 text-sm text-[#969696]
        sm:grid-cols-[64px_minmax(0,1fr)_160px] sm:px-6"
      >
        <span>Image</span>
        <span>Name</span>
        <span className="text-center">Decision</span>
      </div>

      <div className="mb-3 border-t border-[#D9D9D9]" />

      {/* Friends list */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size={32} className="text-[#9281C4]" />
        </div>
      ) : error ? (
        <p className="py-10 text-center text-red-500">{error}</p>
      ) : friends.length === 0 ? (
        <p className="py-10 text-center text-[#777777]">You don't have any friends yet.</p>
      ) : filteredFriends.length === 0 ? (
        <p className="py-10 text-center text-[#777777]">No friends match your search.</p>
      ) : (
        <div
          className="flex min-h-0 flex-1 flex-col
                    gap-3 overflow-y-auto px-1 pb-3"
        >
          {filteredFriends.map((friend) => (
            <div
              key={friend.id}
              //   className="flex items-center gap-4
              //           rounded-2xl bg-[#F6F4FB] p-4"
              className="grid grid-cols-[40px_minmax(0,1fr)_110px]
            items-center gap-3 rounded-2xl bg-white p-2
            sm:grid-cols-[64px_minmax(0,1fr)_160px]"
            >
              <div className="relative w-fit">
                {friend.avatar_url ? (
                  <img
                    src={resolveImageUrl(friend.avatar_url)}
                    alt={friend.display_name}
                    className="size-10 sm:size-14 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="flex size-10 sm:size-14 items-center
                    justify-center rounded-full bg-[#E8E3F5]"
                  >
                    <UserRound size={24} className="text-[#81719F]" />
                  </div>
                )}

                <span
                  className={`absolute bottom-0 right-0 size-3.5 rounded-full
                border-2 border-white ${friend.is_online ? 'bg-green-500' : 'bg-gray-400'}`}
                  title={friend.is_online ? 'Online' : 'Offline'}
                />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm text-[#222222] sm:text-lg">{friend.display_name}</p>

                <p className="truncate text-xs text-[#777777] sm:text-sm">@{friend.username}</p>
              </div>
              <button
                type="button"
                onClick={() => onRemoveFriend(friend)}
                disabled={removingFriendId !== null}
                className="cursor-pointer rounded-xl
                    border border-[#F5B9C0] bg-[#FDF1F1]
                    px-3 py-2 text-xs text-[#585858]
                    transition-colors hover:bg-[#FBE5E7]
                    disabled:cursor-not-allowed disabled:opacity-50
                    sm:px-5 sm:py-3 sm:text-sm"
              >
                {removingFriendId === friend.id ? 'Removing...' : 'Remove friend'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
