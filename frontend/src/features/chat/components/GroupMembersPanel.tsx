import { Eye } from 'lucide-react'
import type { EventDetails } from '../../events/types/event.types'
import { useAuth } from '../../auth/hooks/useAuth'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type GroupMembersPanelProps = {
  creator: EventDetails['creator']
  members: EventDetails['accepted_members']
  onSelectProfile: (user: ProfilePreviewUser) => void
}

export default function GroupMembersPanel({
  creator,
  members,
  onSelectProfile,
}: GroupMembersPanelProps) {
  const { user } = useAuth()
  const currentUserId = user?.id

  const groupMembers = [
    { ...creator, role: 'Creator' },
    ...members
      .filter((member) => member.id !== creator.id)
      .map((member) => ({
        ...member,
        role: 'Member',
      })),
  ]

  return (
    <section className="flex max-h-[400px] min-h-0 min-w-0 flex-col overflow-hidden rounded-4xl bg-[#fff] xl:h-full xl:max-h-none">
      <div className="shrink-0 border-b-[1px] border-[#D9D9D9]">
        <div className="flex min-h-[96px] items-center gap-5 px-4 py-6 ml-4">
          <h2 className="text-xl font-normal">Group members list</h2>

          <span className="flex size-8 items-center justify-center rounded-full bg-[#e0d9ee] text-sm">
            {groupMembers.length}
          </span>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <div className="mt-5 grid shrink-0 grid-cols-[48px_1fr_80px] items-center gap-3 px-3 text-sm text-[#777777]">
          <span>Image</span>
          <span>Name</span>
          <span>Role</span>
        </div>
        <div className="custom-scrollbar mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {groupMembers.map((member) => (
            <button
              key={member.id}
              type="button"
              onClick={() =>
                onSelectProfile({
                  ...member,
                  roleLabel: member.role,
                })
              }
              aria-label={`View ${member.id === currentUserId ? 'your' : `${member.display_name}'s`} profile`}
              className="group grid w-full cursor-pointer grid-cols-[48px_1fr_80px] items-center gap-3 rounded-2xl bg-[#ebe7ff] p-3 text-left transition-colors hover:bg-[#e1dafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
                {member.avatar_url ? (
                  <img
                    src={resolveImageUrl(member.avatar_url)}
                    alt={member.display_name}
                    className="size-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex size-12 items-center justify-center rounded-full bg-[#ffffff]">
                    {member.display_name.charAt(0).toUpperCase()}
                  </div>
                )}

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Eye size={16} />
                </span>

                <span
                  className={`absolute bottom-0 right-0 z-10 size-3.5
      rounded-full border-2 border-white ${member.is_online ? 'bg-green-500' : 'bg-gray-400'}`}
                  title={member.is_online ? 'Online' : 'Offline'}
                />
              </div>

              <div className="flex min-w-0 items-center gap-2">
                <p className="min-w-0 truncate font-medium text-[#222222] transition-colors group-hover:text-[#584189]">
                  {member.id === currentUserId ? 'You' : member.display_name}
                </p>
                <span className="hidden shrink-0 rounded-full bg-[#f0ebfb] px-2 py-0.5 text-[11px] font-medium text-[#6e67c5] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                  View profile
                </span>
              </div>

              <span className="text-sm text-[#777777]">{member.role}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
