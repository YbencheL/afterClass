import type { EventDetails } from '../../events/types/event.types'
import { useAuth } from '../../auth/hooks/useAuth'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

type GroupMembersPanelProps = {
  creator: EventDetails['creator']
  members: EventDetails['accepted_members']
}

export default function GroupMembersPanel({ creator, members }: GroupMembersPanelProps) {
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
            <div
              key={member.id}
              className="grid grid-cols-[48px_1fr_80px] items-center gap-3 rounded-2xl bg-[#ebe7ff] p-3"
            >
              <div className="relative w-fit">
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
                  className={`absolute bottom-0 right-0 size-3.5
      rounded-full border-2 border-white ${member.is_online ? 'bg-green-500' : 'bg-gray-400'}`}
                  title={member.is_online ? 'Online' : 'Offline'}
                />
              </div>

              <p className="min-w-0 truncate font-medium">
                {member.id === currentUserId ? 'You' : member.display_name}
              </p>

              <span className="text-sm text-[#777777]">{member.role}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
