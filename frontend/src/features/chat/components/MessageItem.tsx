import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { ChatMessage } from '../types/chat.types'

type MessageItemProps = {
  message: ChatMessage
  currentUserId: string | undefined
  creatorId: string
}

export default function MessageItem({ message, currentUserId, creatorId }: MessageItemProps) {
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
        {!isOwnMessage &&
          (sender?.avatar_url ? (
            <img
              src={resolveImageUrl(sender.avatar_url)}
              alt={sender.display_name}
              className="size-8 rounded-full object-cover"
            />
          ) : (
            <div className="flex size-8 items-center justify-center rounded-full bg-[#ebe7ff] text-sm">
              {senderName.charAt(0).toUpperCase()}
            </div>
          ))}

        <span className="text-sm text-[#333333]">
          {senderName} - {role}
        </span>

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
