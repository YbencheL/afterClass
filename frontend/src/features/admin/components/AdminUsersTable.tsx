import { useState } from 'react'
import { Search, Eye, Pencil, Trash2 } from 'lucide-react'
import type { AdminUser } from '../types/admin.types'
import type { UserRole } from '../../auth/types/auth.types'
import IconButton from '../../../shared/ui/IconButton'
import Input from '../../../shared/ui/Input'
import Select from '../../../shared/ui/Select'
import StatusBadge from '../../../shared/ui/StatusBadge'
import Avatar from '../../../shared/ui/Avatar'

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
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-ac-primary-strong" />

          <Input
            type="search"
            name="admin-user-search"
            aria-label="Search users"
            placeholder="Search users..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-12"
          />
        </div>

        <div className="shrink-0">
          <Select
            name="admin-role-filter"
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as UserRole | 'all')}
          >
            <option value="all">All roles</option>
            <option value="user">Regular users</option>
            <option value="admin">Administrators</option>
          </Select>
        </div>
      </div>

      <p className="mb-4 text-sm text-ac-muted" aria-live="polite">
        Showing {filteredUsers.length} of {users.length} users
      </p>

      {/* Users table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-ac-surface text-sm text-ac-primary-strong">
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

          <tbody className="divide-y divide-ac-border">
            {filteredUsers.map((user) => (
              <tr key={user.id} className="transition-colors hover:bg-ac-hover">
                <td className="px-4 py-4">
                  <button
                    type="button"
                    onClick={() => onView(user.id)}
                    aria-label={`View ${user.display_name}'s profile`}
                    className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                  >
                    <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                      <Avatar src={user.avatar_url} name={user.display_name} size="xs" />

                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Eye size={16} />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-ac-text-strong transition-colors group-hover:text-ac-primary-strong">
                          {user.display_name}
                        </p>
                        <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                          View profile
                        </span>
                      </div>

                      <p className="truncate text-xs text-ac-muted">@{user.username}</p>
                    </div>
                  </button>
                </td>

                <td className="px-4 py-4 text-sm text-ac-text">{user.email}</td>

                <td className="px-4 py-4">
                  <StatusBadge
                    variant={user.role === 'admin' ? 'primary' : 'neutral'}
                    className="capitalize"
                  >
                    {user.role}
                  </StatusBadge>
                </td>

                <td className="whitespace-nowrap px-4 py-4 text-sm text-ac-muted">
                  {new Date(user.created_at).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <IconButton
                      label={`View ${user.display_name}`}
                      title="View user"
                      onClick={() => onView(user.id)}
                    >
                      <Eye size={20} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Edit ${user.display_name}`}
                      title="Edit user"
                      onClick={() => onEdit(user)}
                    >
                      <Pencil size={20} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Delete ${user.display_name}`}
                      title={
                        user.role === 'admin' ? 'Administrators cannot be deleted' : 'Delete user'
                      }
                      variant="danger"
                      disabled={user.role === 'admin' || deletingUserId !== null}
                      onClick={() => onDelete(user)}
                    >
                      <Trash2 size={20} aria-hidden="true" />
                    </IconButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="py-12 text-center text-sm text-ac-muted">
            No users match your search.
          </div>
        )}
      </div>
    </div>
  )
}
