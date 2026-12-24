import { LegalLayout, LegalSection, type LegalContentsItem } from '../components/layout/LegalLayout';

const privacyContents: readonly LegalContentsItem[] = [
  { id: 'policy-scope', label: 'About this policy' },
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
    introduction="This policy explains how RelayVault uses your information and the choices you have."
    contents={privacyContents}
    effectiveDate={{ dateTime: '2026-12-24', label: '24 December 2026' }}
  >
    <LegalSection id="policy-scope" title="About this policy">
      <p>
        This policy covers the RelayVault website, accounts, handoffs, and scheduled check-ins.
      </p>
    </LegalSection>

    <LegalSection id="information-we-collect" title="Information we collect">
      <dl className="divide-y divide-line">
        <div className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm font-semibold leading-6 text-ink">Account and sign-in</dt>
          <dd>
            Email address, optional name, password hash, email-verification status, session records, and account
            timestamps. If you add a profile picture, we store it with your account. If you enable multi-factor
            authentication, we store an encrypted authenticator secret and hashed recovery codes.
          </dd>
        </div>
        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm font-semibold leading-6 text-ink">Handoffs</dt>
          <dd>
            Titles, recipient email addresses, opening limits, expiry settings, status and event times, instruction
            content, and attachments.
          </dd>
        </div>
        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm font-semibold leading-6 text-ink">Scheduled check-ins</dt>
          <dd>
            Your cadence, time and time zone, grace and reminder settings, contact email addresses, status, and the
            instructions and attachments that may be released if the schedule reaches its release condition.
          </dd>
        </div>
        <div className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-sm font-semibold leading-6 text-ink">Security and service records</dt>
          <dd>
            Request identifiers, account identifiers where applicable, actions and routes, response status, timestamps,
            and source IP addresses in the security audit log. Handoff event records can include browser details and a
            keyed hash of an IP address. Service email records include recipient addresses and delivery status.
          </dd>
        </div>
      </dl>
    </LegalSection>

    <LegalSection id="cookies-and-browser-storage" title="Cookies and browser storage">
      <p>
        Essential cookies support sign-in, account linking, and reauthentication.
      </p>
      <p>
        Local storage saves your theme and sidebar preferences. Session storage may hold temporary sign-in information
        or an email address while you complete an email change.
      </p>
    </LegalSection>

    <LegalSection id="how-we-use-information" title="How we use information">
      <p>
        We use your information to manage and secure accounts, operate the handoffs and check-ins you create, send
        service messages, respond to support requests, prevent abuse, and maintain the service. We do not sell personal
        information or use it for advertising.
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
        If you choose Google sign-in or link a Google account, we receive a Google account identifier, verified
        email address, and name if Google provides it. We do not request access to Gmail, Google Drive, contacts, or
        calendar data.
      </p>
      <p>
        We use Google identity information for sign-in, account linking, and account security, in accordance with the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>.
      </p>
    </LegalSection>

    <LegalSection id="when-we-share-information" title="When we share information">
      <ul className="space-y-3">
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
        Service providers may process information outside your country under their service terms and any applicable data
        transfer safeguards.
      </p>
    </LegalSection>

    <LegalSection id="retention-and-deletion" title="Retention and deletion">
      <p>
        Account information remains while the account is active. Handoffs and scheduled check-ins stay in your account
        until you delete them; their links can be revoked or expire earlier. A handoff link also stops working when its
        opening limit is reached. Check-in release links are valid for up to 72 hours and may be revoked sooner. Link
        expiry does not delete the handoff or scheduled check-in. Handoff attachments expire with the handoff. Scheduled
        check-in attachments remain until you remove them or delete the schedule.
      </p>
      <p>
        Security audit records expire after 365 days. Completed email delivery records expire 30 days after completion.
        Sessions and short-lived sign-in, verification, and reset records expire at their set times. Database cleanup may
        happen after these expiry times.
      </p>
      <p>
        Copies in service-provider backups may remain under the providers’ retention schedules.
      </p>
    </LegalSection>

    <LegalSection id="your-choices" title="Your choices and requests">
      <p>
        In the app, you can update account details, remove your profile picture, revoke links, delete instructions, and
        change or pause a scheduled check-in. Account deletion is not self-service. To request account closure or access,
        correction, or deletion of personal information, use the contact address below. We may verify your identity
        before handling a request.
      </p>
      <p>
        You can remove RelayVault’s access in your Google Account settings. This does not delete your RelayVault account.
      </p>
    </LegalSection>

    <LegalSection id="security" title="Security">
      <p>
        We use encrypted connections, password hashing, limited session lifetimes, and security logging. No online
        service can guarantee complete security, so keep your account credentials and private links confidential.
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
