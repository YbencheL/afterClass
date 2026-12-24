import LegalPageLayout from '../components/LegalPageLayout'

const headingClass = 'mb-3 text-xl font-medium text-ac-text-strong sm:text-2xl'
const listClass = 'mt-2 list-disc space-y-1 pl-6'

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout title="Privacy Policy" lastUpdated="December 4, 2026">
      <p>
        After Class is a platform designed to help students connect, organize activities and
        participate in events. This Privacy Policy explains how we collect, use and manage your
        personal information when you use our platform.
      </p>

      <section>
        <h2 className={headingClass}>1. Information we collect</h2>

        <p>
          When you create an account and use After Class, we collect information necessary to
          provide our services, including:
        </p>

        <ul className={listClass}>
          <li>Username, display name and email address.</li>
          <li>Profile picture and biography.</li>
          <li>Events you create and participation requests.</li>
          <li>Friendships and event invitations.</li>
          <li>Group chat messages and notifications.</li>
          <li>Event ratings and comments.</li>
          <li>Authentication and account security information.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>2. How we use your information</h2>

        <p>We use your information to:</p>

        <ul className={listClass}>
          <li>Create and manage your account.</li>
          <li>Authenticate users and maintain secure sessions.</li>
          <li>Allow users to create and join events.</li>
          <li>Enable communication between event participants.</li>
          <li>Provide notifications and event invitations.</li>
          <li>Allow participants to rate completed events.</li>
          <li>Maintain the security of the platform.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>3. Information visible to other users</h2>

        <p>
          Your username, display name, profile picture and certain profile information may be
          visible to other users. Events you create and ratings you submit may also be visible to
          other authenticated users.
        </p>

        <p className="mt-2">
          Group chat messages are available to authorized members of the corresponding event.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>4. Cookies and authentication</h2>

        <p>
          After Class uses authentication cookies to manage user sessions and maintain access to
          authenticated features. These cookies allow users to remain signed in when navigating or
          refreshing the application.
        </p>

        <p className="mt-2">Users can end their current session by logging out.</p>
      </section>

      <section>
        <h2 className={headingClass}>5. Data security</h2>

        <p>
          We use security measures designed to protect user accounts and personal information,
          including password hashing, authentication controls and optional two-factor
          authentication.
        </p>

        <p className="mt-2">
          Users are responsible for protecting their passwords and authentication credentials.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>6. Third-party services</h2>

        <p>
          After Class supports Google Sign-In when configured. Users who choose this authentication
          method are also subject to Google's applicable privacy policies.
        </p>

        <p className="mt-2">
          Email services may be used to deliver account-related communications, personal data
          exports and security notifications.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>7. Managing your personal data</h2>

        <p>You can manage your personal information directly through your profile settings.</p>

        <ul className={listClass}>
          <li>View and update your profile information.</li>
          <li>Upload, replace or remove your profile picture.</li>
          <li>Manage your account security settings.</li>
          <li>Export a copy of your personal data in JSON format.</li>
          <li>Request permanent account deletion.</li>
        </ul>

        <p className="mt-2">
          Data export and account deletion are available in the Privacy &amp; Data section of your
          profile.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>8. Account deletion and data retention</h2>

        <p>
          When you delete your account, your account information is anonymized, your authentication
          sessions are revoked, and your profile picture is removed.
        </p>

        <p className="mt-2">
          Existing messages and event ratings may remain visible under the name "Deleted User" to
          preserve the continuity of conversations and event history.
        </p>

        <p className="mt-2">Account deletion is permanent and cannot be undone.</p>
      </section>

      <section>
        <h2 className={headingClass}>9. Changes to this Privacy Policy</h2>

        <p>
          This Privacy Policy may be updated when the platform, its features or its data management
          practices change. The latest version will be available on this page.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>10. Contact</h2>

        <p>
          For questions regarding your privacy or personal data, please contact the After Class
          project team.
        </p>
      </section>
    </LegalPageLayout>
  )
}
