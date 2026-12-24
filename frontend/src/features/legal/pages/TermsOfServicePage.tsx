import LegalPageLayout from '../components/LegalPageLayout'

const headingClass = 'mb-3 text-xl font-medium text-ac-text-strong sm:text-2xl'
const listClass = 'mt-2 list-disc space-y-1 pl-6'

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout title="Terms of Service" lastUpdated="December 4, 2026">
      <p>
        Welcome to After Class. These Terms of Service describe the rules and responsibilities
        associated with using our platform. By creating an account and using After Class, you agree
        to these terms.
      </p>

      <section>
        <h2 className={headingClass}>1. About After Class</h2>

        <p>
          After Class is a platform designed to help students connect, organize activities, discover
          events and participate in shared experiences outside of class.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>2. User accounts</h2>

        <p>When creating and using an account, you agree to:</p>

        <ul className={listClass}>
          <li>Provide accurate account information.</li>
          <li>Keep your authentication credentials secure.</li>
          <li>Use only accounts you are authorized to access.</li>
          <li>Take responsibility for your account activity.</li>
          <li>Report suspected unauthorized access to the project team.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>3. Acceptable use</h2>

        <p>
          Users must respect other members of the After Class community. The following activities
          are prohibited:
        </p>

        <ul className={listClass}>
          <li>Harassment, bullying or discrimination.</li>
          <li>Publishing illegal, harmful or offensive content.</li>
          <li>Impersonating another person.</li>
          <li>Sending spam or misleading invitations.</li>
          <li>Sharing another user's private information without permission.</li>
          <li>Attempting to compromise the platform or its security.</li>
          <li>Using the platform for fraudulent or illegal activities.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>4. Event organization</h2>

        <p>Event organizers are responsible for:</p>

        <ul className={listClass}>
          <li>Providing accurate event information.</li>
          <li>Choosing appropriate and safe activity locations.</li>
          <li>Managing participation requests fairly.</li>
          <li>Respecting the agreed event schedule.</li>
          <li>Cancelling events when they can no longer take place.</li>
          <li>Respecting applicable laws and safety requirements.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>5. Event participation</h2>

        <p>
          Users may request to participate in available events. Participation is subject to
          acceptance by the event organizer.
        </p>

        <p className="mt-2">
          Participants are expected to respect other members, follow event instructions and withdraw
          their participation if they are unable to attend.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>6. Communication and friendships</h2>

        <p>
          After Class provides friendship, invitation and group chat features to facilitate
          communication between users.
        </p>

        <p className="mt-2">
          Users must communicate respectfully and must not use these features to send threats,
          abusive messages, unwanted promotions or harmful content.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>7. Event ratings</h2>

        <p>
          Accepted participants may rate an event after it ends, within the available seven-day
          rating period.
        </p>

        <ul className={listClass}>
          <li>Ratings must reflect genuine experiences.</li>
          <li>Each eligible participant may rate an event only once.</li>
          <li>Event creators cannot rate their own events.</li>
          <li>Comments must be respectful and relevant to the event.</li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>8. User-generated content</h2>

        <p>
          Users are responsible for the content they publish, including profile pictures, event
          descriptions, event images, messages and ratings.
        </p>

        <p className="mt-2">
          Users must have the necessary rights or permission to upload and share their content on
          the platform.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>9. Account deletion</h2>

        <p>
          Users may request account deletion through the Privacy &amp; Data section of their profile
          settings.
        </p>

        <p className="mt-2">
          Account deletion is permanent. Personal account information is anonymized, while existing
          messages and ratings may remain visible under the name "Deleted User".
        </p>
      </section>

      <section>
        <h2 className={headingClass}>10. Platform availability and responsibility</h2>

        <p>
          After Class facilitates the organization of activities but does not directly organize or
          supervise events created by users.
        </p>

        <p className="mt-2">
          Users are responsible for evaluating the suitability and safety of activities before
          participating. The platform may experience temporary interruptions, maintenance or
          technical issues.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>11. Changes to these terms</h2>

        <p>
          These Terms of Service may be updated as the platform and its functionality evolve. The
          latest version will be available on this page.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>12. Contact</h2>

        <p>
          For questions regarding these terms or the use of After Class, please contact the project
          team.
        </p>
      </section>
    </LegalPageLayout>
  )
}
