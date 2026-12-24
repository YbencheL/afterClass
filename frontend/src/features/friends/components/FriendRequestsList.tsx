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
        <LoadingSpinner size={32} className="text-ac-primary-strong" />
      </div>
    )
  }

  if (error) {
    return <p className="py-10 text-center text-sm text-ac-danger">{error}</p>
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
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ac-primary-strong">
              Incoming requests ({incoming.length})
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {incoming.map((person) => {
              const isBusy = processingUserId === person.id
              return (
                <div
                  key={person.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated px-3.5 py-3 shadow-xs transition-all hover:border-ac-border-strong hover:bg-ac-hover"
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
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                  >
                    <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                      <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Eye size={18} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ac-text-strong sm:text-base">
                        {person.display_name}
                      </p>
                      <p className="truncate text-xs text-ac-muted sm:text-sm">
                        @{person.username}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/messages/${person.id}`}
                      aria-label={`Message ${person.display_name}`}
                      title="Message"
                      className="grid size-9 cursor-pointer place-items-center rounded-xl border border-ac-border-strong bg-ac-secondary text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onAccept(person.id, person.display_name)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-ac-primary-strong px-3.5 py-2 text-xs font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                    >
                      <Check size={15} aria-hidden="true" />
                      <span>{isBusy ? 'Saving...' : 'Accept'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onDecline(person.id, person.display_name, false)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300/70 bg-rose-50 px-3 py-2 text-xs font-medium text-ac-danger transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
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
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ac-muted">
              Sent requests ({outgoing.length})
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {outgoing.map((person) => {
              const isBusy = processingUserId === person.id
              return (
                <div
                  key={person.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated px-3.5 py-3 shadow-xs transition-all hover:border-ac-border-strong hover:bg-ac-hover"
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
                    className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                  >
                    <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ac-text-strong sm:text-base">
                        {person.display_name}
                      </p>
                      <p className="flex items-center gap-1 truncate text-xs text-ac-muted sm:text-sm">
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
                      className="grid size-9 cursor-pointer place-items-center rounded-xl border border-ac-border-strong bg-ac-secondary text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      disabled={processingUserId !== null}
                      onClick={() => void onDecline(person.id, person.display_name, true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-ac-border-strong bg-ac-surface px-3 py-2 text-xs font-medium text-ac-text transition-colors hover:bg-ac-secondary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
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
