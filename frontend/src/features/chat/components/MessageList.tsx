import type { ChatMessage, UnreadSnapshot } from '../types/chat.types'
import MessageItem from './MessageItem'
import { useAuth } from '../../auth/hooks/useAuth'
import { Fragment } from 'react'
import UnreadMessagesSeparator from './UnreadMessagesSeparator'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type MessageListProps = {
  messages: ChatMessage[]
  creatorId: string
  initialUnread: UnreadSnapshot | null
  onSelectProfile: (user: ProfilePreviewUser) => void
  onReportMessage?: (message: ChatMessage) => void
}

export default function MessageList({
  messages,
  creatorId,
  initialUnread,
  onSelectProfile,
  onReportMessage,
}: MessageListProps) {
  const { user } = useAuth()
  const firstUnreadMessageId =
    initialUnread && initialUnread.count > 0
      ? messages.find(
          (message) =>
            message.type === 'user' &&
            message.sender !== null &&
            message.sender.id !== user?.id &&
            (initialUnread.lastReadId === null || message.id > initialUnread.lastReadId),
        )?.id
      : undefined

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-[#999999]">No messages yet. Start the conversation!</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {messages.map((message) => (
        <Fragment key={message.id}>
          {initialUnread && message.id === firstUnreadMessageId && (
            <UnreadMessagesSeparator count={initialUnread.count} />
          )}

          <MessageItem
            message={message}
            currentUserId={user?.id}
            creatorId={creatorId}
            onSelectProfile={onSelectProfile}
            onReportMessage={onReportMessage}
          />
        </Fragment>
      ))}
    </div>
  )
}
