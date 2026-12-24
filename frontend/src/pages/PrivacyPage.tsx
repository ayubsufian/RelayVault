import { LegalLayout, LegalSection, type LegalContentsItem } from '../components/layout/LegalLayout';

const privacyContents: readonly LegalContentsItem[] = [
  { id: 'who-operates-relayvault', label: 'Who operates RelayVault' },
  { id: 'information-we-collect', label: 'Information we collect' },
  { id: 'cookies-and-browser-storage', label: 'Cookies and browser storage' },
  { id: 'how-we-use-information', label: 'How we use information' },
  { id: 'content-protection', label: 'How content is protected' },
  { id: 'google-sign-in', label: 'Google sign-in' },
  { id: 'when-we-share-information', label: 'When we share information' },
  { id: 'retention-and-deletion', label: 'Retention and deletion' },
  { id: 'your-choices', label: 'Your choices and requests' },
  { id: 'security', label: 'Security' },
  { id: 'children', label: "Children's privacy" },
  { id: 'changes-and-contact', label: 'Changes and contact' },
];

export const PrivacyPage = () => (
  <LegalLayout
    page="privacy"
    title="Privacy policy"
    introduction="This policy explains what RelayVault collects, why we use it, when information is shared, and the choices you have."
    contents={privacyContents}
    effectiveDate={{ dateTime: '2026-12-24', label: '24 December 2026' }}
  >
    <LegalSection id="who-operates-relayvault" title="Who operates RelayVault">
      <p>
        RelayVault is the name of the service. This policy covers its website, account features, handoffs, and scheduled
        check-ins.
      </p>
    </LegalSection>

    <LegalSection id="information-we-collect" title="Information we collect">
      <dl className="divide-y divide-line">
        <div className="grid gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5">
          <dt className="text-sm font-semibold leading-6 text-ink">Account and sign-in</dt>
          <dd>
            Email address, optional name, password hash, email-verification status, and account timestamps. If you add a
            profile picture, we store it with your account. If you enable multi-factor authentication, we store an
            encrypted authenticator secret and hashed recovery codes.
          </dd>
        </div>
        <div className="grid gap-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5">
          <dt className="text-sm font-semibold leading-6 text-ink">Handoffs</dt>
          <dd>
            Titles, recipient email addresses, opening limits, expiry settings, status and event times, instruction
            content, and attachments.
          </dd>
        </div>
        <div className="grid gap-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5">
          <dt className="text-sm font-semibold leading-6 text-ink">Scheduled check-ins</dt>
          <dd>
            Your cadence, time and time zone, grace and reminder settings, contact email addresses, status, and the
            instructions and attachments that may be released if the schedule reaches its release condition.
          </dd>
        </div>
        <div className="grid gap-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5">
          <dt className="text-sm font-semibold leading-6 text-ink">Security and service records</dt>
          <dd>
            Request identifiers, account identifiers where applicable, actions and routes, response status, timestamps,
            and source IP addresses in the security audit log. Handoff event records can include timestamps, browser
            details, and a keyed hash of an IP address.
          </dd>
        </div>
      </dl>
    </LegalSection>

    <LegalSection id="cookies-and-browser-storage" title="Cookies and browser storage">
      <p>
        Essential cookies keep you signed in and support short-lived sign-in, account-linking, and reauthentication
        flows. They are used to operate account features, not for advertising.
      </p>
      <p>
        Your browser stores your theme and sidebar preference in local storage. Session storage may hold short-lived
        sign-in continuation information or an unfinished email-change address while you complete that flow.
      </p>
    </LegalSection>

    <LegalSection id="how-we-use-information" title="How we use information">
      <p>
        We use information to create and secure accounts, verify email addresses, authenticate users, prepare and deliver
        handoff links, run scheduled check-ins, send service messages, respond to support requests, prevent abuse, and
        maintain or troubleshoot RelayVault. We do not sell personal information or use it for advertising.
      </p>
    </LegalSection>

    <LegalSection id="content-protection" title="How content is protected">
      <p>
        RelayVault encrypts instruction content and attachment contents in the application before saving them to the
        database. The service can decrypt that content to show it to you and deliver it to the recipients you choose.
      </p>
      <aside className="rounded-panel border border-seal/50 bg-seal-pale px-4 py-3 text-ink" aria-label="Encryption detail">
        <p className="text-sm font-semibold leading-6">This is application-level encryption, not end-to-end encryption.</p>
      </aside>
      <p>
        Titles, recipient and contact email addresses, schedules, access settings, and status information are operational
        data and are not all encrypted in the same way as instruction content. Emails to recipients can include a
        handoff title and access link.
      </p>
    </LegalSection>

    <LegalSection id="google-sign-in" title="Google sign-in">
      <p>
        If you choose Google sign-in or link a Google account, RelayVault receives basic identity information used for
        authentication and account linking: a Google account identifier, verified email address, and name when Google
        provides it. RelayVault does not request access to Gmail, Google Drive, contacts, or calendar data.
      </p>
      <p>
        Google identity information is used for sign-in, account linking, and account security. RelayVault does not sell
        Google user data or use it for advertising. Our use is limited to the sign-in features described here and follows
        the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>.
      </p>
    </LegalSection>

    <LegalSection id="when-we-share-information" title="When we share information">
      <ul className="space-y-2">
        <li>
          <strong>People you choose:</strong> RelayVault sends messages and links to the recipient and check-in contact
          email addresses you provide. Anyone who obtains a link may be able to use it until its opening limit or expiry
          is reached, or you revoke it.
        </li>
        <li>
          <strong>Service providers:</strong> Vercel serves the frontend; Railway runs the API; MongoDB Atlas provides the
          database; Upstash provides Redis-based rate limiting and operational data; Brevo sends transactional email; and
          Google provides Google sign-in. These providers process information as needed to provide their services.
        </li>
        <li>
          <strong>Safety and legal reasons:</strong> Information may be disclosed when reasonably needed to respond to a
          valid legal request, protect users or the service, investigate abuse, or enforce the terms.
        </li>
      </ul>
      <p>
        We do not share information with advertisers. Service providers may process information outside your country,
        subject to their service terms and the safeguards that apply to them.
      </p>
    </LegalSection>

    <LegalSection id="retention-and-deletion" title="Retention and deletion">
      <p>
        Account information is kept while the account is active. You can delete handoffs and scheduled instructions in
        the app. Deletion disables their links and removes related content from active service records. A link stops
        working when it is revoked or expires, but expiry alone does not automatically delete the entire handoff record.
      </p>
      <p>
        Security audit events are retained for 365 days. Session records and short-lived verification, reset, and
        sign-in records are removed after expiry; automated cleanup may not happen at the exact expiry time. Handoff
        attachments are scheduled for removal when the handoff expires.
      </p>
      <p>
        Account deletion is not currently self-service. Contact us to request account closure or deletion. We will
        explain what can be removed and what may need to remain for security, legal, or operational reasons. Copies in
        provider backups or logs, where applicable, may remain until their normal retention cycle ends.
      </p>
    </LegalSection>

    <LegalSection id="your-choices" title="Your choices and requests">
      <p>
        You can update account details, remove your profile picture, revoke links, delete instructions, and change or
        stop a scheduled check-in in the app. You can also ask us to access, correct, or delete personal information by
        contacting us. We may need to verify your identity before handling a request.
      </p>
      <p>
        You can remove RelayVault's Google access in your Google Account settings. This does not delete your RelayVault
        account; contact us if you also want the account closed.
      </p>
    </LegalSection>

    <LegalSection id="security" title="Security">
      <p>
        We use safeguards such as encrypted connections, application-level encryption for instruction and attachment
        content, password hashing, limited session lifetimes, and security logging. No online service can guarantee that
        information will always remain secure, so keep your account credentials and private links confidential.
      </p>
    </LegalSection>

    <LegalSection id="children" title="Children's privacy">
      <p>
        RelayVault is not designed for children below the minimum age required to use an online service in their
        location. If you believe a child has provided personal information, contact us using the address below.
      </p>
    </LegalSection>

    <LegalSection id="changes-and-contact" title="Changes and contact">
      <p>
        We may update this policy as RelayVault or its data practices change. We will update the effective date and, for
        material changes, provide notice through the service or by email where appropriate.
      </p>
      <p>
        For privacy questions or requests, email <a href="mailto:r8168000@gmail.com">r8168000@gmail.com</a>.
      </p>
    </LegalSection>
  </LegalLayout>
);
