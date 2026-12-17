import { UserRound } from 'lucide-react'
import type { EventApplication, EventMember } from '../types/event.types'
import { useState } from 'react'
import type { Friend } from '../../friends/types/friend.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import ConfirmModal from '../../../shared/ui/ConfirmModal'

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
  isFriendsLoading: boolean
  friendsError: string
  currentUserId: string | undefined
  addingFriendId: string | null
  onAddFriend: (userId: string) => Promise<void>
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
  isFriendsLoading,
  friendsError,
  currentUserId,
  addingFriendId,
  onAddFriend,
}: EventParticipantsPanelProps) {
  const [activeTab, setActiveTab] = useState<'requests' | 'members'>('requests')
  const [memberToKick, setMemberToKick] = useState<{
    applicationId: string
    displayName: string
  } | null>(null)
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
                  className="grid grid-cols-[40px_minmax(0,1fr)]
                  items-center gap-2 rounded-2xl bg-white p-2
                  sm:grid-cols-[64px_minmax(0,1fr)_160px] sm:gap-4"
                >
                  {/* Image */}
                  {request.applicant.avatar_url ? (
                    <img
                      src={resolveImageUrl(request.applicant.avatar_url)}
                      alt={request.applicant.display_name}
                      className="size-14 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex size-14 items-center
            justify-center rounded-full bg-ac-background"
                    >
                      <UserRound size={24} className="text-[#81719F]" />
                    </div>
                  )}

                  {/* Name */}
                  <span className="truncate text-sm sm:text-lg text-[#222222]">
                    {request.applicant.display_name}
                  </span>

                  {/* Decision */}
                  <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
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
                  className="grid grid-cols-[40px_minmax(0,1fr)]
                  items-center gap-2 rounded-2xl bg-white p-2
                  sm:grid-cols-[64px_minmax(0,1fr)_160px] sm:gap-4"
                >
                  {/* Image */}
                  {member.avatar_url ? (
                    <img
                      src={resolveImageUrl(member.avatar_url)}
                      alt={member.display_name}
                      className="size-14 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex size-14 items-center
              justify-center rounded-full bg-ac-background"
                    >
                      <UserRound size={24} className="text-[#81719F]" />
                    </div>
                  )}

                  {/* Name */}
                  <span className="truncate text-lg text-[#222222]">{member.display_name}</span>

                  {/* Decision */}
                  <div className="col-span-2 flex justify-end sm:col-span-1">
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
                      member.id !== currentUserId && (
                        <button
                          type="button"
                          onClick={() => onAddFriend(member.id)}
                          disabled={
                            isFriendsLoading ||
                            Boolean(friendsError) ||
                            addingFriendId !== null ||
                            isFriend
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
                                ? 'Added'
                                : addingFriendId === member.id
                                  ? 'Adding...'
                                  : 'Add friend'}
                        </button>
                      )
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
    </div>
  )
}
