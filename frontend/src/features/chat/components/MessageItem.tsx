import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { ChatMessage } from '../types/chat.types'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type MessageItemProps = {
  message: ChatMessage
  currentUserId: string | undefined
  creatorId: string
  onSelectProfile: (user: ProfilePreviewUser) => void
}

export default function MessageItem({
  message,
  currentUserId,
  creatorId,
  onSelectProfile,
}: MessageItemProps) {
  const sender = message.sender

  const isOwnMessage = sender !== null && sender.id === currentUserId

  const isCreator = sender?.id === creatorId

  const senderName = isOwnMessage ? 'You' : (sender?.display_name ?? 'Unknown user')

  const role = isCreator ? 'creator' : 'member'

  const time = new Date(message.created_at).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  if (message.type === 'system') {
    return (
      <div className="flex justify-center py-2">
        <p className="rounded-full bg-[#F6F4FB] px-4 py-2 text-center text-sm text-[#777777]">
          {message.content}
        </p>
      </div>
    )
  }

  return (
    <div className={`flex min-w-0 flex-col gap-1 ${isOwnMessage ? 'items-end' : 'items-start'}`}>
      {/* Sender information */}
      <div className="flex max-w-full flex-wrap items-center gap-2 px-2">
        {!isOwnMessage && sender ? (
          <button
            type="button"
            onClick={() =>
              onSelectProfile({
                ...sender,
                roleLabel: isCreator ? 'Creator' : 'Member',
              })
            }
            aria-label={`View ${sender.display_name}'s profile`}
            className="group flex cursor-pointer items-center gap-2 rounded-full pr-1 text-left transition-colors hover:text-[#584189]"
          >
            {sender.avatar_url ? (
              <img
                src={resolveImageUrl(sender.avatar_url)}
                alt={sender.display_name}
                className="size-8 rounded-full object-cover ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4]"
              />
            ) : (
              <div className="flex size-8 items-center justify-center rounded-full bg-[#ebe7ff] text-sm ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4]">
                {senderName.charAt(0).toUpperCase()}
              </div>
            )}

            <span className="text-sm text-[#333333] group-hover:text-[#584189] group-hover:underline">
              {senderName} - {role}
            </span>
          </button>
        ) : (
          <>
            {!isOwnMessage && (
              <div className="flex size-8 items-center justify-center rounded-full bg-[#ebe7ff] text-sm">
                {senderName.charAt(0).toUpperCase()}
              </div>
            )}

            <span className="text-sm text-[#333333]">
              {senderName} - {role}
            </span>
          </>
        )}

        <span className="text-xs text-[#999999]">{time}</span>
      </div>

      {/* Message bubble */}
      <div className="w-fit max-w-[85%] rounded-2xl border border-[#E5E1ED] bg-[#F6F4FB] px-4 py-3 sm:max-w-[65%]">
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[#333333]">
          {message.content}
        </p>
      </div>
    </div>
  )
}
