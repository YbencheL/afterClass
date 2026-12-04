type UnreadMessagesSeparatorProps = {
  count: number
}

export default function UnreadMessagesSeparator({ count }: UnreadMessagesSeparatorProps) {
  return (
    <div className="flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-[#B7A5E4]" />

      <span className="whitespace-nowrap rounded-full border border-[#B7A5E4] px-4 py-1 text-sm text-[#9281C4]">
        {count} new unread {count === 1 ? 'message' : 'messages'}
      </span>

      <div className="h-px flex-1 bg-[#B7A5E4]" />
    </div>
  )
}
