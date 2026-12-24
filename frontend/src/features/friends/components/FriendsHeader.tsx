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
      rounded-3xl bg-ac-surface p-2"
    >
      <button
        type="button"
        onClick={() => onTabChange('list')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs transition-colors sm:py-4 sm:text-base ${
            activeTab === 'list'
              ? 'bg-ac-secondary font-medium text-ac-text-strong shadow-sm'
              : 'text-ac-muted hover:bg-ac-hover hover:text-ac-text'
          }`}
      >
        Friends
        <span className="rounded-full bg-ac-surface-elevated px-2 py-0.5 text-xs text-ac-text tabular-nums">
          {friendsCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('requests')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs transition-colors sm:py-4 sm:text-base ${
            activeTab === 'requests'
              ? 'bg-ac-secondary font-medium text-ac-text-strong shadow-sm'
              : 'text-ac-muted hover:bg-ac-hover hover:text-ac-text'
          }`}
      >
        Requests
        {incomingRequestsCount > 0 && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-medium text-white tabular-nums">
            {incomingRequestsCount > 99 ? '99+' : incomingRequestsCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onTabChange('find')}
        className={`flex cursor-pointer items-center
          justify-center gap-2 rounded-3xl px-2 py-3.5
          text-xs transition-colors sm:py-4 sm:text-base ${
            activeTab === 'find'
              ? 'bg-ac-secondary font-medium text-ac-text-strong shadow-sm'
              : 'text-ac-muted hover:bg-ac-hover hover:text-ac-text'
          }`}
      >
        Find friends
      </button>
    </div>
  )
}
