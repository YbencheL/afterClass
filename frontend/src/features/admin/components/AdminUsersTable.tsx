import { useState } from 'react'
import { Search, UserRound, Eye, Pencil, Trash2 } from 'lucide-react'
import type { AdminUser } from '../types/admin.types'
import type { UserRole } from '../../auth/types/auth.types'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

type AdminUsersTableProps = {
  users: AdminUser[]
  onView: (userId: string) => void
  onEdit: (user: AdminUser) => void
  onDelete: (user: AdminUser) => void
  deletingUserId: string | null
}

export default function AdminUsersTable({
  users,
  onView,
  onEdit,
  onDelete,
  deletingUserId,
}: AdminUsersTableProps) {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all')

  const searchTerm = search.trim().toLowerCase()

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.username.toLowerCase().includes(searchTerm) ||
      user.display_name.toLowerCase().includes(searchTerm) ||
      user.email.toLowerCase().includes(searchTerm)

    const matchesRole = roleFilter === 'all' || user.role === roleFilter

    return matchesSearch && matchesRole
  })

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#81719F]" />

          <input
            type="search"
            aria-label="Search users"
            placeholder="Search users..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-xl border border-[#E0D9EE] bg-[#F8F7FC] py-3 pl-12 pr-4 outline-none focus:border-[#9281C4]"
          />
        </div>

        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value as UserRole | 'all')}
          className="rounded-xl border border-[#E0D9EE] bg-[#F8F7FC] px-4 py-3 outline-none focus:border-[#9281C4]"
        >
          <option value="all">All roles</option>
          <option value="user">Regular users</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      <p className="mb-4 text-sm text-[#777777]" aria-live="polite">
        Showing {filteredUsers.length} of {users.length} users
      </p>

      {/* Users table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-[#F5F3FC] text-sm text-[#81719F]">
            <tr>
              <th scope="col" className="rounded-l-xl px-4 py-4 font-medium">
                User
              </th>

              <th scope="col" className="px-4 py-4 font-medium">
                Email
              </th>

              <th scope="col" className="px-4 py-4 font-medium">
                Role
              </th>

              <th scope="col" className=" px-4 py-4 font-medium">
                Joined
              </th>
              <th scope="col" className="rounded-r-xl px-4 py-4 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#E5DFF3]">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="transition-colors hover:bg-[#FAF9FD]">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    {user.avatar_url ? (
                      <img
                        src={resolveImageUrl(user.avatar_url)}
                        alt=""
                        className="size-11 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#EDEAF8]">
                        <UserRound size={22} className="text-[#81719F]" />
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-medium text-[#222222]">{user.display_name}</p>

                      <p className="text-xs text-[#777777]">@{user.username}</p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 text-sm text-[#585858]">{user.email}</td>

                <td className="px-4 py-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs capitalize ${
                      user.role === 'admin'
                        ? 'bg-[#D8CFEE] text-[#655384]'
                        : 'bg-[#F0F0F0] text-[#666666]'
                    }`}
                  >
                    {user.role}
                  </span>
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-[#777777]">
                  {new Date(user.created_at).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      title="View user"
                      aria-label={`View ${user.display_name}`}
                      onClick={() => onView(user.id)}
                      className="rounded-lg p-2 text-[#81719F] transition-colors hover:bg-[#EDEAF8]"
                    >
                      <Eye size={20} />
                    </button>
                    <button
                      type="button"
                      title="Edit user"
                      aria-label={`Edit ${user.display_name}`}
                      onClick={() => onEdit(user)}
                      className="rounded-lg p-2 text-[#81719F] transition-colors hover:bg-[#EDEAF8]"
                    >
                      <Pencil size={20} />
                    </button>
                    <button
                      type="button"
                      title={
                        user.role === 'admin' ? 'Administrators cannot be deleted' : 'Delete user'
                      }
                      aria-label={`Delete ${user.display_name}`}
                      disabled={user.role === 'admin' || deletingUserId !== null}
                      onClick={() => onDelete(user)}
                      className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="py-12 text-center text-sm text-[#777777]">
            No users match your search.
          </div>
        )}
      </div>
    </div>
  )
}
