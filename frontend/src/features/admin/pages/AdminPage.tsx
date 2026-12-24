import { useEffect, useState } from 'react'
import { Flag, ShieldCheck } from 'lucide-react'
import { listAdminUsers, deleteAdminUser } from '../api/admin.api'
import {
  listAdminReports,
  updateAdminReportStatus,
  type ModerationReport,
  type ReportStatus,
} from '../../events/api/features.api'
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
  const [activeTab, setActiveTab] = useState<'users' | 'reports'>('users')
  const [reports, setReports] = useState<ModerationReport[]>([])
  const [reportFilter, setReportFilter] = useState<'all' | ReportStatus>('open')
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null)
  const { showToast } = useToast()

  useEffect(() => {
    if (activeTab !== 'reports') return
    const controller = new AbortController()

    async function loadReports() {
      setIsLoadingReports(true)
      try {
        const data = await listAdminReports(reportFilter, controller.signal)
        if (!controller.signal.aborted) setReports(data)
      } catch (err) {
        if (!controller.signal.aborted) {
          showToast({
            message: err instanceof Error ? err.message : 'Failed to load reports.',
            variant: 'error',
          })
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingReports(false)
      }
    }

    void loadReports()
    return () => controller.abort()
  }, [activeTab, reportFilter, showToast])

  async function handleReportAction(reportId: string, status: ReportStatus) {
    setUpdatingReportId(reportId)
    try {
      const updated = await updateAdminReportStatus(reportId, status)
      setReports((prev) =>
        reportFilter === 'all'
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : prev.filter((item) => item.id !== updated.id),
      )
      showToast({ message: `Report marked as ${status}.`, variant: 'success' })
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to update report.',
        variant: 'error',
      })
    } finally {
      setUpdatingReportId(null)
    }
  }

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
      <div className="rounded-3xl border border-ac-border bg-ac-background p-4 sm:p-8">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-ac-secondary p-4">
              <ShieldCheck size={30} className="text-ac-primary-strong" />
            </div>

            <div>
              <h1 className="text-3xl text-ac-text-strong">Administration</h1>

              <p className="mt-1 text-sm text-ac-muted">
                Manage users and review moderation reports.
              </p>
            </div>
          </div>

          <div className="flex rounded-full border border-ac-border bg-ac-surface-elevated p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                activeTab === 'users'
                  ? 'bg-ac-secondary text-ac-text-strong'
                  : 'text-ac-muted hover:text-ac-text-strong'
              }`}
            >
              Users
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition-colors ${
                activeTab === 'reports'
                  ? 'bg-ac-secondary text-ac-text-strong'
                  : 'text-ac-muted hover:text-ac-text-strong'
              }`}
            >
              <Flag size={14} aria-hidden="true" />
              Reports
            </button>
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
              <div
                key={stat.label}
                className="rounded-2xl border border-ac-border bg-ac-surface-elevated p-5"
              >
                <p className="text-sm text-ac-muted">{stat.label}</p>

                <p className="mt-2 text-3xl text-ac-primary-strong">{stat.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Users or Reports section */}
        {activeTab === 'users' ? (
          <section className="rounded-2xl border border-ac-border bg-ac-surface-elevated p-4 sm:p-6">
            <h2 className="mb-6 text-xl text-ac-text-strong">Users management</h2>

            {isLoading ? (
              <p className="py-10 text-center text-ac-muted">Loading users...</p>
            ) : error ? (
              <div className="flex flex-col items-center gap-4 py-10">
                <p className="text-center text-ac-danger">{error}</p>

                <Button onClick={() => setRefreshKey((prev) => prev + 1)}>Try again</Button>
              </div>
            ) : users.length === 0 ? (
              <p className="py-10 text-center text-ac-muted">No users found.</p>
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
        ) : (
          <section className="rounded-2xl border border-ac-border bg-ac-surface-elevated p-4 sm:p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl text-ac-text-strong">Moderation reports</h2>
              <div className="flex gap-1.5 rounded-full border border-ac-border bg-ac-surface p-1">
                {(['open', 'resolved', 'dismissed', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setReportFilter(status)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                      reportFilter === status
                        ? 'bg-ac-secondary text-ac-text-strong'
                        : 'text-ac-muted hover:text-ac-text-strong'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {isLoadingReports ? (
              <p className="py-10 text-center text-ac-muted">Loading reports...</p>
            ) : reports.length === 0 ? (
              <p className="py-10 text-center text-ac-muted">No {reportFilter} reports.</p>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-ac-border bg-ac-surface p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-ac-secondary px-2.5 py-0.5 font-medium capitalize text-ac-text-strong">
                          {report.target_type.replace('_', ' ')}
                        </span>
                        <span className="rounded-full border border-ac-border-strong bg-ac-surface-elevated px-2.5 py-0.5 capitalize text-ac-muted">
                          {report.status}
                        </span>
                        <span className="text-ac-muted">
                          by @{report.reporter.username} ·{' '}
                          {new Date(report.created_at).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-ac-text-strong">{report.reason}</p>
                      {report.details && (
                        <p className="text-xs text-ac-text">{report.details}</p>
                      )}
                      <p className="font-mono text-[11px] text-ac-muted">
                        Target ID: {report.target_id}
                      </p>
                    </div>

                    {report.status === 'open' && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          disabled={updatingReportId === report.id}
                          onClick={() => void handleReportAction(report.id, 'resolved')}
                          className="cursor-pointer rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800/60 dark:bg-emerald-950/45 dark:text-emerald-300 dark:hover:bg-emerald-950/75"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          disabled={updatingReportId === report.id}
                          onClick={() => void handleReportAction(report.id, 'dismissed')}
                          className="cursor-pointer rounded-xl border border-ac-border-strong bg-ac-surface-elevated px-3.5 py-2 text-xs font-medium text-ac-text hover:bg-ac-hover disabled:opacity-50"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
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
