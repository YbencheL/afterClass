import { useEffect, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { listAdminUsers, deleteAdminUser } from '../api/admin.api'
import type { AdminUser } from '../types/admin.types'
import AdminUsersTable from '../components/AdminUsersTable'
import UserDetailsModal from '../components/UserDetailsModal'
import EditUserModal from '../components/EditUserModal'
import { useAuth } from '../../auth/hooks/useAuth'
import Button from '../../../shared/ui/Button'
import Alert from '../../../shared/ui/Alert'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import { useToast } from '../../../shared/ui/useToast'

export default function AdminPage() {
  const { user: currentUser, setUser } = useAuth()

  const [editingUser, setEditingUser] = useState<AdminUser | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [userPendingDelete, setUserPendingDelete] = useState<AdminUser | null>(null)
  const { showToast } = useToast()

  useEffect(() => {
    const controller = new AbortController()

    async function loadUsers() {
      setIsLoading(true)
      setError('')

      try {
        const data = await listAdminUsers(controller.signal)

        if (!controller.signal.aborted) {
          setUsers(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load users.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadUsers()

    return () => controller.abort()
  }, [refreshKey])

  const totalUsers = users.length

  const adminCount = users.filter((user) => user.role === 'admin').length

  const regularUserCount = users.filter((user) => user.role === 'user').length

  function handleUserUpdated(updatedUser: AdminUser) {
    setUsers((previousUsers) =>
      previousUsers.map((user) => (user.id === updatedUser.id ? updatedUser : user)),
    )

    if (currentUser?.id === updatedUser.id) {
      setUser(updatedUser)
    }

    setEditingUser(null)
    showToast({ message: `Updated ${updatedUser.display_name}.`, variant: 'success' })
  }

  function requestUserDelete(user: AdminUser) {
    if (
      !currentUser ||
      user.role === 'admin' ||
      user.id === currentUser.id ||
      deletingUserId !== null
    ) {
      return
    }
    setUserPendingDelete(user)
  }

  async function confirmUserDelete() {
    const user = userPendingDelete
    if (
      !user ||
      !currentUser ||
      user.role === 'admin' ||
      user.id === currentUser.id ||
      deletingUserId !== null
    ) {
      return
    }

    setDeletingUserId(user.id)
    setDeleteError('')

    try {
      await deleteAdminUser(user.id)

      setUsers((previousUsers) => previousUsers.filter((item) => item.id !== user.id))
      setUserPendingDelete(null)
      showToast({ message: `${user.display_name} was deleted.`, variant: 'info' })
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete user.')
      setUserPendingDelete(null)
    } finally {
      setDeletingUserId(null)
    }
  }

  return (
    <main className="w-full px-2 pt-28 pb-2">
      <div className="rounded-3xl border border-[#E0D9EE] bg-ac-background p-4 sm:p-8">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <div className="rounded-2xl bg-[#D8CFEE] p-4">
            <ShieldCheck size={30} className="text-[#81719F]" />
          </div>

          <div>
            <h1 className="text-3xl text-[#222222]">Administration</h1>

            <p className="mt-1 text-sm text-[#777777]">Manage users and their accounts.</p>
          </div>
        </div>

        {/* Statistics */}
        {!isLoading && !error && (
          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: 'Total accounts', value: totalUsers },
              { label: 'Regular users', value: regularUserCount },
              { label: 'Administrators', value: adminCount },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white p-5">
                <p className="text-sm text-[#777777]">{stat.label}</p>

                <p className="mt-2 text-3xl text-[#81719F]">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Users section */}
        <section className="rounded-2xl bg-white p-4 sm:p-6">
          <h2 className="mb-6 text-xl text-[#222222]">Users management</h2>

          {isLoading ? (
            <p className="py-10 text-center text-[#777777]">Loading users...</p>
          ) : error ? (
            <div className="flex flex-col items-center gap-4 py-10">
              <p className="text-center text-red-600">{error}</p>

              <Button onClick={() => setRefreshKey((prev) => prev + 1)}>Try again</Button>
            </div>
          ) : users.length === 0 ? (
            <p className="py-10 text-center text-[#777777]">No users found.</p>
          ) : (
            <>
              {deleteError && (
                <Alert variant="error" className="mb-4">
                  {deleteError}
                </Alert>
              )}

              <AdminUsersTable
                users={users}
                onView={setSelectedUserId}
                onEdit={setEditingUser}
                onDelete={requestUserDelete}
                deletingUserId={deletingUserId}
              />
            </>
          )}
        </section>
      </div>
      {selectedUserId !== null && (
        <UserDetailsModal
          key={selectedUserId}
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
      {editingUser && currentUser && (
        <EditUserModal
          key={editingUser.id}
          user={editingUser}
          currentUserId={currentUser.id}
          onClose={() => setEditingUser(null)}
          onUpdated={handleUserUpdated}
        />
      )}
      <ConfirmModal
        isOpen={userPendingDelete !== null}
        title="Delete user account?"
        message={
          userPendingDelete
            ? `Are you sure you want to delete ${userPendingDelete.display_name}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete user"
        isLoading={deletingUserId !== null}
        onConfirm={() => void confirmUserDelete()}
        onCancel={() => setUserPendingDelete(null)}
      />
    </main>
  )
}
