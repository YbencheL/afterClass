import { Check, Clock, Eye, Inbox, MessageCircle, X } from 'lucide-react'
import { Link } from 'react-router'
import Avatar from '../../../shared/ui/Avatar'
import EmptyState from '../../../shared/ui/EmptyState'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import type { FriendRequestItem } from '../types/friend.types'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type FriendRequestsListProps = {
  incoming: FriendRequestItem[]
  outgoing: FriendRequestItem[]
  isLoading: boolean
  error: string
  processingUserId: string | null
  onAccept: (userId: string, displayName: string) => Promise<void>
  onDecline: (userId: string, displayName: string, isOutgoing: boolean) => Promise<void>
  onViewProfile: (profile: ProfilePreviewUser) => void
}

export default function FriendRequestsList({
  incoming,
  outgoing,
  isLoading,
  error,
  processingUserId,
  onAccept,
  onDecline,
  onViewProfile,
}: FriendRequestsListProps) {
  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size={32} className="text-[#9281C4]" />
      </div>
    )
  }

  if (error) {
    return <p className="py-10 text-center text-sm text-red-500">{error}</p>
  }

  if (incoming.length === 0 && outgoing.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No pending friend requests"
        message="When someone sends you a friend request, it will appear here."
      />
    )
  }

  return (
    <div className="custom-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-1 pb-3">
      {incoming.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#6b5a94]">
              Incoming requests ({incoming.length})
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {incoming.map((person) => {
              const isBusy = processingUserId === person.id
              return (
                <div
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece7f7] bg-white px-3.5 py-3 shadow-xs transition-all hover:border-[#d8cef0] hover:bg-[#FAF9FD]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onViewProfile({
                        id: person.id,
                        username: person.username,
                        display_name: person.display_name,
                        avatar_url: person.avatar_url,
                        bio: person.bio,
                        created_at: person.created_at,
                        is_online: person.is_online,
                        friendship_status: 'pending_received',
                      })
                    }
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                  >
                    <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
                      <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Eye size={18} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#222222] sm:text-base">
                        {person.display_name}
                      </p>
                      <p className="truncate text-xs text-[#777777] sm:text-sm">
                        @{person.username}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/messages/${person.id}`}
                      aria-label={`Message ${person.display_name}`}
                      title="Message"
                      className="grid size-9 cursor-pointer place-items-center rounded-xl border border-[#cfc2ee] bg-[#f2edfc] text-[#4b3280] transition-colors hover:bg-[#e5dcf8]"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onAccept(person.id, person.display_name)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#908AE0] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#7d76d6] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <Check size={15} aria-hidden="true" />
                      <span>{isBusy ? 'Saving...' : 'Accept'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onDecline(person.id, person.display_name, false)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#F5B9C0] bg-[#FDF1F1] px-3 py-2 text-xs font-medium text-[#A94C55] transition-colors hover:bg-[#FBE5E7] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <X size={15} aria-hidden="true" />
                      <span className="hidden sm:inline">Decline</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {outgoing.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[#777777]">
              Sent requests ({outgoing.length})
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {outgoing.map((person) => {
              const isBusy = processingUserId === person.id
              return (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#ece7f7] bg-white px-3.5 py-3 shadow-xs transition-all hover:border-[#d8cef0] hover:bg-[#FAF9FD]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onViewProfile({
                        id: person.id,
                        username: person.username,
                        display_name: person.display_name,
                        avatar_url: person.avatar_url,
                        bio: person.bio,
                        created_at: person.created_at,
                        is_online: person.is_online,
                        friendship_status: 'pending_sent',
                      })
                    }
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                  >
                    <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#222222] sm:text-base">
                        {person.display_name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-[#777777] sm:text-sm">
                        <Clock size={12} aria-hidden="true" />
                        Pending • @{person.username}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/messages/${person.id}`}
                      aria-label={`Message ${person.display_name}`}
                      title="Send a message request"
                      className="grid size-9 cursor-pointer place-items-center rounded-xl border border-[#cfc2ee] bg-[#f2edfc] text-[#4b3280] transition-colors hover:bg-[#e5dcf8]"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onDecline(person.id, person.display_name, true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFD8F0] bg-[#F7F4FC] px-3 py-2 text-xs font-medium text-[#5B4A84] transition-colors hover:bg-[#EDE6FA] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <X size={15} aria-hidden="true" />
                      <span>{isBusy ? 'Cancelling...' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}
