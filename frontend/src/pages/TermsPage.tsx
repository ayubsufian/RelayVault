import { LegalLayout, LegalSection, type LegalContentsItem } from '../components/layout/LegalLayout';

const termsContents: readonly LegalContentsItem[] = [
  { id: 'service', label: 'The service' },
  { id: 'account-and-security', label: 'Account and security' },
  { id: 'instructions-and-links', label: 'Instructions and links' },
  { id: 'acceptable-use', label: 'Acceptable use' },
  { id: 'availability-and-providers', label: 'Availability and providers' },
  { id: 'ownership-and-changes', label: 'Ownership and changes' },
  { id: 'disclaimers-and-liability', label: 'Disclaimers and liability' },
  { id: 'ending-use-and-contact', label: 'Ending use and contact' },
];

export const TermsPage = () => (
  <LegalLayout
    page="terms"
    title="Terms of service"
    introduction="These terms explain the rules for using RelayVault. By creating an account or using the service, you agree to them."
    contents={termsContents}
    effectiveDate={{ dateTime: '2026-12-24', label: '24 December 2026' }}
  >
    <LegalSection id="service" title="The service">
      <p>
        RelayVault lets you prepare instructions and share them with chosen recipients through email links. You can also
        set recurring check-ins. If you miss one, RelayVault can send reminders during its grace period and alert
        confirmed contacts with time-limited access if the period ends before you check in.
      </p>
      <p>
        RelayVault is for communication and planning. It does not monitor safety or provide emergency or medical
        response. A missed check-in does not show that someone is in danger. For urgent help, contact emergency services
        or someone directly.
      </p>
    </LegalSection>

    <LegalSection id="account-and-security" title="Account and security">
      <p>
        You must be legally able to agree to these terms where you live. Use an email address you control, keep your
        password and multi-factor recovery codes private, and keep your account details current. You are responsible for
        activity through your account; tell us promptly if you suspect unauthorized access.
      </p>
    </LegalSection>

    <LegalSection id="instructions-and-links" title="Instructions and links">
      <p>
        You keep ownership of the content you provide. You are responsible for its accuracy and legality, and for having
        permission to share it. Check recipient addresses before sending.
      </p>
      <p>
        You allow RelayVault to host, encrypt, process, display, and transmit your content as needed to provide the
        features you choose, protect the service, and send related service messages. Our{' '}
        <a href="/privacy">Privacy policy</a> explains how we handle personal information.
      </p>
      <p>
        Anyone with an access link may be able to view its content until the link expires, reaches its opening limit, or
        is revoked. Revoking a link stops future access through it, but cannot undo information already viewed or copied.
      </p>
      <p>
        You can revoke or delete a handoff, or pause or delete a scheduled check-in and remove its contacts. Deleting a
        handoff or schedule disables its links and removes its instructions and attachments from active service records.
        We cannot recall emails already sent.
      </p>
    </LegalSection>

    <LegalSection id="acceptable-use" title="Acceptable use">
      <p>
        Do not use RelayVault to violate the law or another person's rights, threaten or harm anyone, send unwanted
        messages, distribute malicious content, disrupt the service, or bypass its security controls.
      </p>
      <p>
        We may restrict or suspend access to address abuse, security risks, legal requirements, or a material breach of
        these terms. When practical, we will explain the reason and give you a chance to resolve the issue.
      </p>
    </LegalSection>

    <LegalSection id="availability-and-providers" title="Availability and providers">
      <p>
        RelayVault depends on third-party services for hosting, storage, email, and optional Google sign-in. Network or
        provider issues may delay or interrupt features, email, or scheduled actions. Those providers' terms and privacy
        practices also apply to their services.
      </p>
    </LegalSection>

    <LegalSection id="ownership-and-changes" title="Ownership and changes">
      <p>
        RelayVault's name, branding, software, and design belong to the service operator or its licensors. These terms
        do not give you ownership of them.
      </p>
      <p>
        We may change features and update these terms as the service changes. We will post an updated effective date and
        notify you of material changes through the service or by email. Where applicable law requires your acceptance,
        we will ask for it before updated terms apply. If you do not agree to a change, stop using RelayVault.
      </p>
    </LegalSection>

    <LegalSection id="disclaimers-and-liability" title="Disclaimers and liability">
      <p>
        RelayVault is provided on an "as available" basis. We do not guarantee uninterrupted operation, successful email
        delivery, or that a recipient will open or act on an instruction. To the extent permitted by applicable law, we
        disclaim warranties not expressly stated in these terms.
      </p>
      <p>
        To the extent permitted by applicable law, RelayVault is not responsible for indirect, incidental, special, or
        consequential loss. Nothing in these terms limits responsibility that applicable law does not allow us to
        exclude.
      </p>
    </LegalSection>

    <LegalSection id="ending-use-and-contact" title="Ending use and contact">
      <p>
        You can stop using RelayVault at any time. Account closure is not self-service; to request closure or ask about
        these terms, email <a href="mailto:r8168000@gmail.com">r8168000@gmail.com</a>.
      </p>
    </LegalSection>
  </LegalLayout>
);
