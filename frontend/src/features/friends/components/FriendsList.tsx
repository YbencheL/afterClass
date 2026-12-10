import Avatar from '../../../shared/ui/Avatar'
import EmptyState from '../../../shared/ui/EmptyState'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import type { Friend } from '../types/friend.types'

type FriendsListProps = {
  friends: Friend[]
  filteredFriends: Friend[]
  isLoading: boolean
  error: string
  removingFriendId: string | null
  onRemoveFriend: (friend: Friend) => Promise<void>
  onViewFriend: (friend: Friend) => void
}

export default function FriendsList({
  friends,
  filteredFriends,
  isLoading,
  error,
  removingFriendId,
  onRemoveFriend,
  onViewFriend,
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
        <EmptyState message="You don't have any friends yet." />
      ) : filteredFriends.length === 0 ? (
        <EmptyState message="No friends match your search." />
      ) : (
        <div
          className="flex min-h-0 flex-1 flex-col
                    gap-3 overflow-y-auto px-1 pb-3"
        >
          {filteredFriends.map((friend) => (
            <div
              key={friend.id}

              className="grid grid-cols-[40px_minmax(0,1fr)_110px]
            items-center gap-3 rounded-2xl bg-white p-2
            sm:grid-cols-[64px_minmax(0,1fr)_160px]"
            >
              <div className="relative w-fit">
                <Avatar src={friend.avatar_url} name={friend.display_name} size="responsive" />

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
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onViewFriend(friend)}
                  className="cursor-pointer rounded-xl border border-ac-primary
                bg-ac-secondary px-3 py-2 text-xs text-ac-text
                 transition-colors hover:bg-ac-primary sm:px-5 sm:py-3 sm:text-sm"
                >
                  View profile
                </button>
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
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
