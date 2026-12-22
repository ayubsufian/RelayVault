import { LegalLayout, LegalSection } from '../components/layout/LegalLayout';

export const PrivacyPage = () => (
  <LegalLayout
    page="privacy"
    title="Privacy Policy"
    introduction="This policy explains what RelayVault handles when you prepare private instructions, share them with recipients, or set up a scheduled check-in. It also explains the choices available to you."
  >
    <LegalSection title="Who operates RelayVault">
      <p>RelayVault is the name of the service and its operator. This policy applies to RelayVault’s website, account features, handoffs, and scheduled check-ins.</p>
      <p>Privacy and account requests: <strong>[REPLACE BEFORE PUBLIC LAUNCH: add a monitored public support email address]</strong>.</p>
    </LegalSection>

    <LegalSection title="Information we handle">
      <ul className="space-y-2">
        <li><strong>Account and sign-in:</strong> your email address, optional name, password hash, email-verification state, and account timestamps. If you add a profile picture, we store the image. If you enable multi-factor authentication, we store an encrypted authenticator secret and hashed recovery codes.</li>
        <li><strong>Instructions and recipients:</strong> handoff titles, recipient email addresses, opening limits, expiry settings, status and event times, instructions, and attachments.</li>
        <li><strong>Scheduled check-ins:</strong> your selected cadence, time and time zone, grace and reminder settings, contact email addresses, status, and the instructions and attachments to be released if the schedule reaches its release condition.</li>
        <li><strong>Security and service records:</strong> request identifiers, account identifiers where applicable, actions and routes, response status, timestamps, and source IP addresses in the security audit log. Handoff event records can include timestamps, browser user-agent details, and a keyed hash of an IP address.</li>
        <li><strong>Browser storage:</strong> an essential session cookie and short-lived sign-in flow cookies. The browser also stores your theme and layout preference; session storage may hold short-lived sign-in continuation information or an unfinished email-change address.</li>
      </ul>
    </LegalSection>

    <LegalSection title="How instruction content is protected">
      <p>RelayVault encrypts instruction contents and attachment contents in the application before saving them to its database. The service holds the keys needed to decrypt that content so it can show it to you and deliver it to the recipients you choose. This is application-level encryption, not end-to-end encryption.</p>
      <p>Titles, recipient and contact email addresses, schedules, access settings, and status information are operational data and are not all encrypted in the same way as instruction content. Email messages sent to recipients can include a handoff title and an access link.</p>
    </LegalSection>

    <LegalSection title="Google sign-in">
      <p>If you choose Google sign-in or link a Google account, RelayVault receives basic identity information used for authentication and account linking: a Google account identifier, verified email address, and name when Google provides it. RelayVault does not request access to Gmail, Google Drive, contacts, or calendar data.</p>
      <p>Google identity information is used for sign-in, account linking, and account security. RelayVault does not sell Google user data or use it for advertising. Our use is limited to providing the sign-in features described here and follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>.</p>
    </LegalSection>

    <LegalSection title="Why we use information">
      <p>We use information to create and secure accounts, verify email addresses, authenticate users, prepare and deliver handoff links, run scheduled check-ins, send service messages, respond to support requests, prevent abuse, and maintain or troubleshoot the service.</p>
      <p>RelayVault does not use personal information for advertising and does not sell it.</p>
    </LegalSection>

    <LegalSection title="When information is shared">
      <ul className="space-y-2">
        <li><strong>People you choose:</strong> RelayVault sends messages and links to the recipient and check-in contact email addresses you provide. Anyone who obtains a link may be able to use it until its configured opening limit or expiry is reached, or you revoke it.</li>
        <li><strong>Service providers:</strong> RelayVault uses Vercel to serve the frontend, Railway to run the API, MongoDB Atlas for the database, Upstash for Redis-based rate limiting and operational data, Brevo for transactional email, and Google for Google sign-in. These providers process information as needed to provide their services.</li>
        <li><strong>Safety and legal reasons:</strong> information may be disclosed when reasonably needed to respond to a valid legal request, protect users or the service, investigate abuse, or enforce these terms.</li>
      </ul>
      <p>We do not share information with advertisers. Service providers may process information in locations outside your country, subject to their service terms and the safeguards that apply to them.</p>
    </LegalSection>

    <LegalSection title="Retention and deletion">
      <p>Account information is kept while the account is active. You can delete handoffs and scheduled instructions in the app; deleting them disables their links and removes their related content from the active service records. Handoff links stop working when revoked or expired, but expiration alone does not automatically delete the entire handoff record.</p>
      <p>Security audit events are retained for 365 days. Session records and short-lived verification, reset, and sign-in records are removed after their expiry; automated cleanup may not occur at the exact expiry moment. Attachments for a handoff are scheduled for removal at that handoff’s expiry.</p>
      <p>Account deletion is not currently self-service. Contact the address above to request account closure or deletion. We will explain what can be removed and any information that must remain for security, legal, or operational reasons. Copies in provider backups or logs, where applicable, may remain until their normal retention cycle ends.</p>
    </LegalSection>

    <LegalSection title="Your choices and requests">
      <p>You can update account details, remove your profile picture, revoke links, delete instructions, and change or stop a scheduled check-in in the app. You can also ask us to access, correct, or delete personal information by contacting the address above. We will handle requests under the privacy rules that apply to you and may need to verify your identity first.</p>
      <p>You can remove RelayVault’s Google access from your Google Account settings. This does not itself delete your RelayVault account; contact us if you also want the RelayVault account closed.</p>
    </LegalSection>

    <LegalSection title="Security and children">
      <p>We use safeguards such as encrypted connections, application-level encryption for instruction and attachment content, password hashing, limited session lifetimes, and security logging. No online service can guarantee that information will always remain secure, so keep your account credentials and private links confidential.</p>
      <p>RelayVault is not designed for children below the minimum age required to use an online service in their location. If you believe a child has provided personal information, contact us using the address above.</p>
    </LegalSection>

    <LegalSection title="Changes and contact">
      <p>We may update this policy as the service or its data practices change. We will update the effective date and, for material changes, provide notice through the service or by email where appropriate.</p>
      <p>For privacy questions or requests, contact RelayVault at <strong>[REPLACE BEFORE PUBLIC LAUNCH: add a monitored public support email address]</strong>.</p>
    </LegalSection>
  </LegalLayout>
);
