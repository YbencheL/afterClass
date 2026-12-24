import { Eye, Flag } from 'lucide-react'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { ChatMessage } from '../types/chat.types'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type MessageItemProps = {
  message: ChatMessage
  currentUserId: string | undefined
  creatorId: string
  onSelectProfile: (user: ProfilePreviewUser) => void
  onReportMessage?: (message: ChatMessage) => void
}

export default function MessageItem({
  message,
  currentUserId,
  creatorId,
  onSelectProfile,
  onReportMessage,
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
        <p className="rounded-full bg-ac-surface px-4 py-2 text-center text-sm text-ac-muted">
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
            className="group flex cursor-pointer items-center gap-2 rounded-full pr-1 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
          >
            <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
              {sender.avatar_url ? (
                <img
                  src={resolveImageUrl(sender.avatar_url)}
                  alt={sender.display_name}
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-8 items-center justify-center rounded-full bg-ac-secondary text-sm text-ac-text-strong">
                  {senderName.charAt(0).toUpperCase()}
                </div>
              )}

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Eye size={14} />
              </span>
            </div>

            <span className="text-sm text-ac-text transition-colors group-hover:text-ac-primary-strong">
              {senderName} - {role}
            </span>
            <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
              View profile
            </span>
          </button>
        ) : (
          <>
            {!isOwnMessage && (
              <div className="flex size-8 items-center justify-center rounded-full bg-ac-secondary text-sm text-ac-text-strong">
                {senderName.charAt(0).toUpperCase()}
              </div>
            )}

            <span className="text-sm text-ac-text">
              {senderName} - {role}
            </span>
          </>
        )}

        <span className="text-xs text-ac-muted">{time}</span>

        {!isOwnMessage && onReportMessage && (
          <button
            type="button"
            onClick={() => onReportMessage(message)}
            aria-label="Report message"
            title="Report message"
            className="cursor-pointer rounded-full p-1 text-ac-muted transition-colors hover:bg-rose-50 hover:text-ac-danger dark:hover:bg-rose-950/40"
          >
            <Flag size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Message bubble */}
      <div
        className={`w-fit max-w-[85%] rounded-2xl border px-4 py-3 sm:max-w-[65%] ${
          isOwnMessage
            ? 'border-ac-border-strong bg-ac-secondary text-ac-text-strong'
            : 'border-ac-border bg-ac-surface text-ac-text'
        }`}
      >
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</p>
      </div>
    </div>
  )
}
