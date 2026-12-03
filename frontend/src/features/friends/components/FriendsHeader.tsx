type FriendsHeaderProps = {
  activeTab: 'list' | 'find'
  onTabChange: (tab: 'list' | 'find') => void
  friendsCount: number
}

export default function FriendsHeader({
  activeTab,
  onTabChange,
  friendsCount,
}: FriendsHeaderProps) {
  return (
    <div
      className="grid shrink-0 grid-cols-2 gap-2
      rounded-3xl bg-[#F6F4FB] p-2"
    >
      <button
        type="button"
        onClick={() => onTabChange('list')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-4
          text-sm text-[#585858] transition-colors sm:text-lg ${
            activeTab === 'list' ? 'bg-[#E8E3F5] shadow-sm' : 'hover:bg-[#E8E3F5]/50'
          }`}
      >
        Friends list
        <span className="rounded-full bg-white px-2 py-1 text-xs">{friendsCount}</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('find')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-4
          text-sm text-[#585858] transition-colors sm:text-lg ${
            activeTab === 'find' ? 'bg-[#E8E3F5] shadow-sm' : 'hover:bg-[#E8E3F5]/50'
          }`}
      >
        Find friends
      </button>
    </div>
  )
}
