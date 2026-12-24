import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

type ChangePasswordFormProps = {
  currentPassword: string
  newPassword: string
  onCurrentPasswordChange: (value: string) => void
  onNewPasswordChange: (value: string) => void
}

export default function ChangePasswordForm({
  currentPassword,
  newPassword,
  onCurrentPasswordChange,
  onNewPasswordChange,
}: ChangePasswordFormProps) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)

  return (
    <section aria-labelledby="profile-password-title">
      <h3
        id="profile-password-title"
        className="mb-5 text-xl text-ac-text-strong underline underline-offset-2 xl:mb-7 xl:text-[22px]"
      >
        Change password
      </h3>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {['Current password', 'New password'].map((label) => (
          <label key={label} className="min-w-0">
            <span className="mb-2 block px-2 text-base text-ac-text xl:mb-3 xl:text-xl">{label}</span>
            <span className="relative block">
              <input
                name={label === 'Current password' ? 'current-password' : 'new-password'}
                type={
                  (label === 'Current password' ? showCurrentPassword : showNewPassword)
                    ? 'text'
                    : 'password'
                }
                placeholder="Enter password"
                value={label === 'Current password' ? currentPassword : newPassword}
                onChange={(event) => {
                  if (label === 'Current password') {
                    onCurrentPasswordChange(event.target.value)
                  } else {
                    onNewPasswordChange(event.target.value)
                  }
                }}
                autoComplete={label === 'Current password' ? 'current-password' : 'new-password'}
                maxLength={128}
                className="h-14 w-full rounded-xl border border-ac-border-strong bg-ac-input px-4 pr-12 text-base text-ac-text placeholder:text-ac-muted/80 outline-none transition-colors focus:border-ac-primary-strong xl:text-xl"
              />

              <button
                type="button"
                onClick={() => {
                  if (label === 'Current password') {
                    setShowCurrentPassword((previous) => !previous)
                  } else {
                    setShowNewPassword((previous) => !previous)
                  }
                }}
                aria-label={`Toggle ${label.toLowerCase()} visibility`}
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-ac-muted transition-colors hover:text-ac-text-strong"
              >
                {(label === 'Current password' ? showCurrentPassword : showNewPassword) ? (
                  <EyeOff size={24} />
                ) : (
                  <Eye size={24} />
                )}
              </button>
            </span>
          </label>
        ))}
      </div>
    </section>
  )
}
