export type FriendsTab = 'list' | 'requests' | 'find'

type FriendsHeaderProps = {
  activeTab: FriendsTab
  onTabChange: (tab: FriendsTab) => void
  friendsCount: number
  incomingRequestsCount: number
}

export default function FriendsHeader({
  activeTab,
  onTabChange,
  friendsCount,
  incomingRequestsCount,
}: FriendsHeaderProps) {
  return (
    <div
      className="grid shrink-0 grid-cols-3 gap-2
      rounded-3xl bg-[#F6F4FB] p-2"
    >
      <button
        type="button"
        onClick={() => onTabChange('list')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs text-[#585858] transition-colors sm:py-4 sm:text-base ${
            activeTab === 'list' ? 'bg-[#E8E3F5] font-medium shadow-sm' : 'hover:bg-[#E8E3F5]/50'
          }`}
      >
        Friends
        <span className="rounded-full bg-white px-2 py-0.5 text-xs tabular-nums">
          {friendsCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('requests')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs text-[#585858] transition-colors sm:py-4 sm:text-base ${
            activeTab === 'requests'
              ? 'bg-[#E8E3F5] font-medium shadow-sm'
              : 'hover:bg-[#E8E3F5]/50'
          }`}
      >
        Requests
        {incomingRequestsCount > 0 && (
          <span className="rounded-full bg-[#D66D7C] px-2 py-0.5 text-xs font-medium text-white tabular-nums">
            {incomingRequestsCount > 99 ? '99+' : incomingRequestsCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onTabChange('find')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs text-[#585858] transition-colors sm:py-4 sm:text-base ${
            activeTab === 'find' ? 'bg-[#E8E3F5] font-medium shadow-sm' : 'hover:bg-[#E8E3F5]/50'
          }`}
      >
        Find friends
      </button>
    </div>
  )
}
