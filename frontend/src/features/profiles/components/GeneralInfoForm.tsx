import Textarea from '../../../shared/ui/Textarea'
import type { LoginResponse } from '../../auth/types/auth.types'

const inputClass =
  'block h-14 w-full min-w-0 rounded-xl border border-ac-border-strong px-4 text-base outline-none transition-colors focus:border-ac-primary-strong xl:px-5 xl:text-2xl'

export default function GeneralInfoForm({
  user,
  username,
  bio,
  onBioChange,
  onUsernameChange,
  displayName,
  onDisplayNameChange,
}: {
  user: LoginResponse
  username: string
  bio: string
  onBioChange: (value: string) => void
  onUsernameChange: (value: string) => void
  displayName: string
  onDisplayNameChange: (value: string) => void
}) {
  return (
    <section aria-labelledby="profile-info-title" className="border-b border-ac-border pb-7">
      <h3
        id="profile-info-title"
        className="mb-5 text-xl text-ac-text-strong underline underline-offset-2 xl:mb-7 xl:text-[22px]"
      >
        General info
      </h3>
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-[minmax(0,0.58fr)_minmax(0,1fr)]">
        <label className="min-w-0">
          <span className="mb-1.5 block px-2 text-base text-ac-text xl:text-xl">Username</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => onUsernameChange(event.target.value)}
            className={`${inputClass} bg-ac-input text-ac-text`}
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1.5 block px-2 text-base text-ac-text xl:text-xl">Email</span>
          <input
            type="email"
            name="email"
            value={user.email ?? ''}
            autoComplete="off"
            readOnly
            className={`${inputClass} bg-ac-hover text-ac-muted`}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1.5 block px-2 text-base text-ac-text xl:text-xl">Display name</span>
          <input
            type="text"
            name="display-name"
            value={displayName}
            onChange={(event) => onDisplayNameChange(event.target.value)}
            minLength={2}
            maxLength={100}
            required
            className={`${inputClass} bg-ac-input text-ac-text`}
          />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1.5 block px-2 text-base text-ac-text xl:text-xl">Biography</span>
          <Textarea
            name="bio"
            value={bio}
            onChange={(event) => onBioChange(event.target.value)}
            placeholder="Type something..."
            maxLength={500}
            rows={2}
            className="block min-h-[92px] resize-none border-ac-border-strong text-base placeholder:text-ac-muted/80 xl:text-xl"
          />
        </label>
      </div>
    </section>
  )
}
