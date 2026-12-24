import { Eye, MessageCircle, UserMinus, Users } from 'lucide-react'
import { Link } from 'react-router'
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
  onRemoveFriend: (friend: Friend) => void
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
      <div className="flex shrink-0 items-center justify-between px-2 pb-2 text-xs text-ac-muted">
        <span>
          {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
        </span>
        <span>Click an avatar or name to view profile</span>
      </div>

      <div className="mb-3 border-t border-ac-border" />

      {/* Friends list */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size={32} className="text-ac-primary-strong" />
        </div>
      ) : error ? (
        <p className="py-10 text-center text-ac-danger">{error}</p>
      ) : friends.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No friends yet"
          message="Switch to Find friends to search and connect with others."
        />
      ) : filteredFriends.length === 0 ? (
        <EmptyState message="No friends match your search." />
      ) : (
        <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-1 pb-3">
          {filteredFriends.map((friend) => (
            <div
              key={friend.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated px-3.5 py-3 shadow-xs transition-all hover:border-ac-border-strong hover:bg-ac-hover"
            >
              <button
                type="button"
                onClick={() => onViewFriend(friend)}
                aria-label={`View ${friend.display_name}'s profile`}
                className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong rounded-xl"
              >
                <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                  <Avatar src={friend.avatar_url} name={friend.display_name} size="responsive" />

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
                    <span className="hidden rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                      View profile
                    </span>
                  </div>

                  <p className="truncate text-xs text-ac-muted sm:text-sm">@{friend.username}</p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to={`/messages/${friend.id}`}
                  aria-label={`Message ${friend.display_name}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-ac-border-strong bg-ac-secondary px-3 py-2 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">Message</span>
                </Link>
                <button
                  type="button"
                  onClick={() => onRemoveFriend(friend)}
                  disabled={removingFriendId !== null}
                  aria-label={`Remove ${friend.display_name} from friends`}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300/70 bg-rose-50 px-3 py-2 text-xs font-medium text-ac-danger transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                  <UserMinus size={15} aria-hidden="true" />
                  <span>{removingFriendId === friend.id ? 'Removing...' : 'Remove'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
