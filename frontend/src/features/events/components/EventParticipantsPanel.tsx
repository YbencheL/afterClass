import { Eye, UserRound } from 'lucide-react'
import type { EventApplication, EventMember } from '../types/event.types'
import { useState } from 'react'
import type { Friend } from '../../friends/types/friend.types'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

type EventParticipantsPanelProps = {
  acceptedCount: number
  neededPeople: number
  members: EventMember[]
  isCreator: boolean
  pendingRequests: EventApplication[]
  isRequestsLoading: boolean
  requestsError: string
  processingApplicationId: string | null
  actionError: string
  onApplicationDecision: (
    applicationId: string,
    decision: 'accept' | 'reject' | 'kick',
  ) => Promise<void>
  acceptedApplications: EventApplication[]
  canAcceptApplications: boolean
  isCancellingEvent: boolean
  canManageParticipants: boolean
  friends: Friend[]
  outgoingRequestIds?: string[]
  incomingRequestIds?: string[]
  isFriendsLoading: boolean
  friendsError: string
  currentUserId: string | undefined
  addingFriendId: string | null
  onAddFriend: (userId: string) => Promise<void>
  waitlistCount?: number
}

export default function EventParticipantsPanel({
  acceptedCount,
  neededPeople,
  members,
  isCreator,
  pendingRequests,
  acceptedApplications,
  isRequestsLoading,
  requestsError,
  processingApplicationId,
  actionError,
  onApplicationDecision,
  canAcceptApplications,
  isCancellingEvent,
  canManageParticipants,
  friends,
  outgoingRequestIds = [],
  incomingRequestIds = [],
  isFriendsLoading,
  friendsError,
  currentUserId,
  addingFriendId,
  onAddFriend,
  waitlistCount = 0,
}: EventParticipantsPanelProps) {
  const [activeTab, setActiveTab] = useState<'requests' | 'members'>('requests')
  const [memberToKick, setMemberToKick] = useState<{
    applicationId: string
    displayName: string
  } | null>(null)
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)
  const showRequests = isCreator && activeTab === 'requests'

  function handleKick(member: EventMember) {
    const application = acceptedApplications.find(
      (application) => application.applicant_id === member.id,
    )

    if (!application) return

    setMemberToKick({
      applicationId: application.id,
      displayName: member.display_name,
    })
  }

  return (
    <div
      className="flex min-h-0 min-w-0 flex-col overflow-hidden
  rounded-4xl border-4 border-white bg-[#eeebf8]"
    >
      <div className="shrink-0 bg-[#F6F4FB] p-3">
        {isCreator ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`flex cursor-pointer items-center
              justify-center flex-wrap gap-1 rounded-3xl px-2 py-3 text-sm
               sm:gap-3 sm:py-5 sm:text-lg text-[#585858] transition-colors ${
                 activeTab === 'requests' ? 'bg-[#E8E3F5] shadow-sm' : 'hover:bg-[#E8E3F5]/50'
               }`}
            >
              New requests
              <span
                className={`rounded-full px-2 py-1 text-xs ${
                  activeTab === 'requests' ? 'bg-[#F9F8FC]' : 'bg-[#E2DCF5]'
                }`}
              >
                {isRequestsLoading ? '...' : requestsError ? '—' : pendingRequests.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('members')}
              className={`flex cursor-pointer items-center
              justify-center flex-wrap gap-1 rounded-3xl px-2 py-3 text-sm
              sm:gap-3 sm:py-5 sm:text-lg text-[#585858] transition-colors ${
                activeTab === 'members' ? 'bg-[#E8E3F5] shadow-sm' : 'hover:bg-[#E8E3F5]/50'
              }`}
            >
              Total members
              <span className="rounded-full bg-[#E2DCF5] px-2 py-1 text-xs">
                {acceptedCount}/{neededPeople}
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-4 py-5">
            <h2 className="text-base sm:text-xl text-[#585858]">Total members of the event</h2>

            <span
              className="flex size-7 items-center
        justify-center rounded-full bg-[#E2DCF5] text-sm"
            >
              {acceptedCount}
            </span>
          </div>
        )}
      </div>
      {actionError && (
        <div
          role="alert"
          className="mx-4 mt-3 rounded-xl border border-red-200
    bg-red-50 p-3 text-sm text-red-600"
        >
          {actionError}
        </div>
      )}
      <div
        className="hidden shrink-0
        grid-cols-[64px_minmax(0,1fr)_160px]
        items-center gap-4 px-6 py-3 text-[#969696]
        sm:grid"
      >
        <span>Image</span>
        <span>Name</span>
        <span className="text-center">Decision</span>
      </div>
      <div className="my-3 border-t border-[#D9D9D9]" />

      {isCreator && waitlistCount > 0 && (
        <div className="mx-4 mb-3 flex items-center justify-between rounded-2xl border border-[#dcd4ef] bg-[#f6f3fd] px-4 py-2 text-xs text-[#4b3c6b]">
          <span>
            <strong>{waitlistCount}</strong> {waitlistCount === 1 ? 'person' : 'people'} on the waitlist
          </span>
          <span className="text-[#6e64cc]">Auto-notified if a spot opens</span>
        </div>
      )}

      {/* Members list */}
      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        {showRequests ? (
          <div className="flex flex-col gap-3">
            {isRequestsLoading ? (
              <div className="flex justify-center py-16">
                <LoadingSpinner size={32} className=" text-[#9281C4]" />
              </div>
            ) : requestsError ? (
              <p className="py-16 text-center text-red-500">{requestsError}</p>
            ) : pendingRequests.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16">
                <UserRound size={36} className="text-[#9281C4]" />

                <p className="text-lg text-[#585858]">No pending requests</p>

                <p className="text-sm text-[#777777]">
                  New participation requests will appear here.
                </p>
              </div>
            ) : (
              pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[#ece7f7] bg-white p-2 shadow-xs transition-all hover:border-[#d8cef0] hover:bg-[#FAF9FD] sm:grid-cols-[minmax(0,1fr)_160px] sm:gap-4"
                >
                  {/* Image & Name */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProfile({
                        ...request.applicant,
                        roleLabel: 'Applicant',
                      })
                    }
                    aria-label={`View ${request.applicant.display_name}'s profile`}
                    className="group flex min-w-0 cursor-pointer items-center gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 sm:gap-4"
                  >
                    <div className="flex shrink-0 items-center sm:w-16">
                      <div className="relative w-fit rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
                        <Avatar
                          src={request.applicant.avatar_url}
                          name={request.applicant.display_name}
                          size="responsive"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Eye size={18} />
                        </span>
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#222222] transition-colors group-hover:text-[#584189] sm:text-base">
                        {request.applicant.display_name}
                      </span>
                      <span className="hidden shrink-0 rounded-full bg-[#f0ebfb] px-2 py-0.5 text-[11px] font-medium text-[#6e67c5] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                        View profile
                      </span>
                    </div>
                  </button>

                  {/* Decision */}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={
                        !canAcceptApplications ||
                        processingApplicationId !== null ||
                        isCancellingEvent
                      }
                      onClick={() => onApplicationDecision(request.id, 'accept')}
                      className="cursor-pointer rounded-xl border border-[#B3DEB7]
                        bg-[#EFF8F0] flex-1 px-3 py-2 text-sm sm:flex-none sm:py-3 text-[#585858]
                        transition-colors hover:bg-[#E5F5E6]
                        disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={
                        !canManageParticipants ||
                        processingApplicationId !== null ||
                        isCancellingEvent
                      }
                      onClick={() => onApplicationDecision(request.id, 'reject')}
                      className="cursor-pointer rounded-xl border border-[#F5B9C0]
                        bg-[#FDF1F1] flex-1 px-3 py-2 text-sm sm:flex-none sm:py-3 text-[#585858]
                        transition-colors hover:bg-[#FBE5E7]
                        disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {members.map((member) => {
              const isFriend = friends.some((friend) => friend.id === member.id)

              return (
                <div
                  key={member.id}
                  className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[#ece7f7] bg-white p-2 shadow-xs transition-all hover:border-[#d8cef0] hover:bg-[#FAF9FD] sm:grid-cols-[minmax(0,1fr)_160px] sm:gap-4"
                >
                  {/* Image & Name */}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProfile({
                        ...member,
                        roleLabel: 'Member',
                      })
                    }
                    aria-label={`View ${member.display_name}'s profile`}
                    className="group flex min-w-0 cursor-pointer items-center gap-2 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 sm:gap-4"
                  >
                    <div className="flex shrink-0 items-center sm:w-16">
                      <div className="relative w-fit rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
                        <Avatar
                          src={member.avatar_url}
                          name={member.display_name}
                          size="responsive"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          <Eye size={18} />
                        </span>
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-sm font-medium text-[#222222] transition-colors group-hover:text-[#584189] sm:text-base">
                        {member.display_name}
                      </span>
                      <span className="hidden shrink-0 rounded-full bg-[#f0ebfb] px-2 py-0.5 text-[11px] font-medium text-[#6e67c5] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                        View profile
                      </span>
                    </div>
                  </button>

                  {/* Decision */}
                  <div className="flex justify-end">
                    {isCreator ? (
                      <button
                        type="button"
                        disabled={
                          !canManageParticipants ||
                          processingApplicationId !== null ||
                          isCancellingEvent ||
                          isRequestsLoading ||
                          Boolean(requestsError) ||
                          !acceptedApplications.some(
                            (application) => application.applicant_id === member.id,
                          )
                        }
                        onClick={() => handleKick(member)}
                        className="cursor-pointer rounded-xl border border-[#F5B9C0]
                    bg-[#FDF1F1] px-7 py-3 text-[#585858]
                    transition-colors hover:bg-[#FBE5E7]
                    disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Kick
                      </button>
                    ) : (
                      currentUserId &&
                      member.id !== currentUserId && (() => {
                        const isRequested = outgoingRequestIds.includes(member.id)
                        const hasIncoming = incomingRequestIds.includes(member.id)
                        return (
                          <button
                            type="button"
                            onClick={() => onAddFriend(member.id)}
                            disabled={
                              isFriendsLoading ||
                              Boolean(friendsError) ||
                              addingFriendId !== null ||
                              isFriend ||
                              isRequested
                            }
                            className="cursor-pointer rounded-full bg-[#E8E2F5]
        px-4 py-2 text-sm transition-colors
        hover:bg-[#DED7EF]
        disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isFriendsLoading
                              ? 'Loading...'
                              : friendsError
                                ? 'Unavailable'
                                : isFriend
                                  ? 'Friends'
                                  : isRequested
                                    ? 'Requested'
                                    : hasIncoming
                                      ? 'Accept'
                                      : addingFriendId === member.id
                                        ? 'Sending...'
                                        : 'Add friend'}
                          </button>
                        )
                      })()
                    )}
                  </div>
                </div>
              )
            })}

            {members.length === 0 && (
              <div
                className="flex flex-col items-center
          justify-center gap-3 py-16"
              >
                <UserRound size={36} className="text-[#9281C4]" />

                <p className="text-lg text-[#585858]">No members yet</p>

                <p className="text-sm text-[#777777]">Accepted participants will appear here.</p>
              </div>
            )}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={memberToKick !== null}
        title="Remove participant?"
        message={
          memberToKick
            ? `Are you sure you want to remove ${memberToKick.displayName} from this event?`
            : ''
        }
        confirmLabel="Remove"
        isLoading={processingApplicationId !== null}
        onConfirm={() => {
          if (!memberToKick) return
          const targetId = memberToKick.applicationId
          setMemberToKick(null)
          void onApplicationDecision(targetId, 'kick')
        }}
        onCancel={() => setMemberToKick(null)}
      />
      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </div>
  )
}
