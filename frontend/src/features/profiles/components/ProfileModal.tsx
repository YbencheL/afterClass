import { useEffect, useRef, useState } from 'react'
import { LogOut, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { logoutUser, getCurrentUser } from '../../auth/api/auth.api'
import { updateProfile, changePassword, uploadAvatar, deleteAvatar } from '../api/profile.api'
import { useAuth } from '../../auth/hooks/useAuth'
import ChangePasswordForm from './ChangePasswordForm'
import GeneralInfoForm from './GeneralInfoForm'
import ProfilePicture from './ProfilePicture'
import TwoFactorSettings from './TwoFactorSettings'
import type { ProfileAction } from './TwoFactorSettings'
import PrivacySettings from './PrivacySettings'
import Alert from '../../../shared/ui/Alert'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import { useToast } from '../../../shared/ui/useToast'

type ProfileModalProps = {
  onClose: () => void
}

export default function ProfileModal({ onClose }: ProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [pending, setPending] = useState<ProfileAction>(null)
  const [logoutError, setLogoutError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [draft, setDraft] = useState({
    username: user?.username ?? '',
    display_name: user?.display_name ?? '',
    bio: user?.bio ?? '',
  })
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const { showToast } = useToast()

  const hasProfileChanges =
    !!user &&
    (draft.username !== user.username ||
      draft.display_name !== user.display_name ||
      draft.bio !== (user.bio ?? ''))

  const isPasswordlessAccount =
    user?.oauth_provider === 'google' || user?.oauth_provider === 'guest'

  const hasPasswordChanges =
    !isPasswordlessAccount && (currentPassword.length > 0 || newPassword.length > 0)
  const isPasswordValid = currentPassword.length > 0 && newPassword.length >= 8

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    closeButtonRef.current?.focus()
    document.body.style.overflow = 'hidden'

    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  async function handleLogout() {
    if (pending) return
    setPending('logout')
    setLogoutError('')

    try {
      await logoutUser()
      setUser(null)
      onClose()
      navigate('/', { replace: true })
    } catch {
      setLogoutError('Logout failed. Please try again.')
    } finally {
      setPending(null)
    }
  }

  async function handleSave() {
    if (!user || pending || (!hasProfileChanges && !hasPasswordChanges)) return

    if (hasPasswordChanges && !isPasswordValid) {
      setSaveError('Enter your current password and a new password of at least 8 characters.')
      return
    }
    setPending('save')
    setSaveError('')
    setSaveSuccess('')

    let passwordChanged = false

    try {
      if (hasPasswordChanges) {
        await changePassword(currentPassword, newPassword)
        passwordChanged = true

        setCurrentPassword('')
        setNewPassword('')
      }

      if (hasProfileChanges) {
        await updateProfile({
          username: draft.username.trim(),
          display_name: draft.display_name.trim(),
          bio: draft.bio,
        })

        const updatedUser = await getCurrentUser()

        if (!updatedUser) {
          throw new Error('Unable to refresh user data')
        }

        setUser(updatedUser)

        setDraft({
          username: updatedUser.username,
          display_name: updatedUser.display_name,
          bio: updatedUser.bio ?? '',
        })
      }

      setSaveSuccess('Changes saved successfully!')
      showToast({ message: 'Profile changes saved.', variant: 'success' })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save changes'

      setSaveError(
        passwordChanged ? `Password changed, but another save step failed: ${message}` : message,
      )
    } finally {
      setPending(null)
    }
  }

  async function handleAvatarChange(file: File | null) {
    if (!user || pending) return

    setSaveError('')
    setSaveSuccess('')

    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

      if (!allowedTypes.includes(file.type)) {
        setSaveError('Only JPG, PNG, WEBP and GIF images are allowed.')
        return
      }

      if (file.size > 5 * 1024 * 1024) {
        setSaveError('Image size must not exceed 5 MB.')
        return
      }
    }

    setPending(file ? 'avatar-upload' : 'avatar-delete')

    try {
      if (file) {
        const avatarUrl = await uploadAvatar(file)

        setUser({
          ...user,
          avatar_url: avatarUrl,
        })

        setSaveSuccess('Profile picture updated successfully!')
        showToast({ message: 'Profile picture updated.', variant: 'success' })
      } else {
        await deleteAvatar()

        setUser({
          ...user,
          avatar_url: null,
        })

        setSaveSuccess('Profile picture removed successfully!')
        showToast({ message: 'Profile picture removed.', variant: 'info' })
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Failed to update profile picture.')
    } finally {
      setPending(null)
    }
  }

  function requestClose() {
    if (pending) return
    if (hasProfileChanges || hasPasswordChanges) {
      setShowDiscardConfirm(true)
      return
    }
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="profile-modal-title"
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        requestClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
      className="fixed inset-0 m-auto h-fit max-h-none w-[calc(100%-2rem)] max-w-[1248px] overflow-visible border-0 bg-transparent p-0 text-[#242424] backdrop:bg-[#21202c]/40 backdrop:backdrop-blur-[5px] xl:w-[calc(100%-8rem)]"
    >
      <button
        ref={closeButtonRef}
        type="button"
        onClick={requestClose}
        disabled={!!pending}
        aria-label="Close profile"
        className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full border-2 border-current text-[#59555f] transition-colors hover:bg-[#dcd4ee] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-current sm:top-[18px] sm:right-5 xl:top-1 xl:right-[calc(100%+21px)] xl:size-[42px] xl:border-4 xl:text-white xl:hover:bg-white/20"
      >
        <X size={22} strokeWidth={3} aria-hidden="true" />
      </button>

      <div className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[26px] bg-[#f8f8f8] shadow-xl sm:max-h-[calc(100dvh-3rem)]">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-[#edeaf9] py-3 pr-14 pl-5 sm:pr-[72px] sm:pl-8 xl:py-[13px] xl:pr-3.5 xl:pl-9">
          <h2 id="profile-modal-title" className="text-xl sm:text-2xl">
            Profile
          </h2>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-5">
            <button
              type="button"
              onClick={handleLogout}
              disabled={!!pending}
              className="cursor-pointer inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-[#4d4558] transition-colors hover:bg-[#e0daf2] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3"
            >
              <LogOut size={16} aria-hidden="true" />
              {pending === 'logout' ? 'Logging out...' : 'Logout'}
            </button>
            <button
              type="submit"
              form="profile-settings-form"
              disabled={!!pending || (!hasProfileChanges && !hasPasswordChanges)}
              className="cursor-pointer min-h-[49px] rounded-xl bg-[#d8cfee] px-4 text-sm text-[#504a59] transition-colors hover:bg-[#cbbde8] disabled:cursor-not-allowed disabled:opacity-50 sm:px-6 sm:text-base xl:px-9 xl:text-xl"
            >
              {pending === 'save' ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </header>

        <div className="custom-scrollbar min-h-0 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 xl:pt-[25px] xl:pr-[29px] xl:pb-[34px] xl:pl-[34px]">
          {logoutError && (
            <Alert variant="error" className="mb-4">
              {logoutError}
            </Alert>
          )}
          {saveError && (
            <Alert variant="error" className="mb-4">
              {saveError}
            </Alert>
          )}

          {saveSuccess && (
            <Alert variant="success" className="mb-4">
              {saveSuccess}
            </Alert>
          )}
          {user && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.74fr)_minmax(0,1fr)] xl:gap-[31px]">
              <div className="min-w-0 space-y-2">
                <ProfilePicture user={user} pending={pending} onAvatarChange={handleAvatarChange} />
                <form
                  id="profile-settings-form"
                  className="space-y-2"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault()
                    void handleSave()
                  }}
                >
                  <GeneralInfoForm
                    user={user}
                    username={draft.username}
                    onUsernameChange={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        username: value,
                      }))
                    }
                    bio={draft.bio}
                    onBioChange={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        bio: value,
                      }))
                    }

                    displayName={draft.display_name}
                    onDisplayNameChange={(value) =>
                      setDraft((previous) => ({
                        ...previous,
                        display_name: value,
                      }))
                    }
                  />
                  {user?.oauth_provider === 'google' || user?.oauth_provider === 'guest' ? (
                    <section
                      aria-labelledby="google-password-title"
                      className="rounded-xl border border-[#dfd8f0] bg-[#edeaf9]/60 p-4"
                    >
                      <h3
                        id="google-password-title"
                        className="mb-1.5 text-lg font-medium text-[#242424]"
                      >
                        {user?.oauth_provider === 'guest' ? 'Guest session' : 'Password settings'}
                      </h3>
                      <p className="text-sm text-[#59555f]">
                        {user?.oauth_provider === 'guest'
                          ? 'You are exploring AfterClass with a temporary guest account. Log out anytime to create or sign in to a permanent account.'
                          : 'Your account uses Google Sign-In. You cannot change your Google password here. To change your password, visit your Google Account settings.'}
                      </p>
                    </section>
                  ) : (
                    <ChangePasswordForm
                      currentPassword={currentPassword}
                      newPassword={newPassword}
                      onCurrentPasswordChange={setCurrentPassword}
                      onNewPasswordChange={setNewPassword}
                    />
                  )}
                </form>
              </div>
              <TwoFactorSettings pending={pending} setPending={setPending} />
              <PrivacySettings
                user={user}
                pending={pending}
                setPending={setPending}
                onAccountDeleted={() => {
                  setUser(null)
                  onClose()
                  navigate('/', { replace: true })
                }}
              />
            </div>
          )}
        </div>
      </div>
      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard unsaved changes?"
        message="You have unsaved changes in your profile. Are you sure you want to close without saving?"
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        onConfirm={() => {
          setShowDiscardConfirm(false)
          onClose()
        }}
        onCancel={() => setShowDiscardConfirm(false)}
      />
    </dialog>
  )
}
