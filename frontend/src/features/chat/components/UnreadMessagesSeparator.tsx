type UnreadMessagesSeparatorProps = {
  count: number
}

export default function UnreadMessagesSeparator({ count }: UnreadMessagesSeparatorProps) {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-ac-primary" />

      <span className="whitespace-nowrap rounded-full border border-ac-primary px-4 py-1 text-sm text-ac-primary-strong">
        {count} new unread {count === 1 ? 'message' : 'messages'}
      </span>

      <div className="h-px flex-1 bg-ac-primary" />
    </div>
  )
}
