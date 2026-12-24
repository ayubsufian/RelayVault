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
        RelayVault lets you prepare instructions, choose recipients and opening limits, and send access links by email.
        You can also set recurring check-ins. If you miss a check-in, RelayVault can send you reminders during its grace
        period. If you do not check in before that period ends, it can alert confirmed contacts with time-limited links
        to your instructions.
      </p>
      <p>
        RelayVault is a communication and planning service, not an emergency-response, medical, or safety-monitoring
        service. A missed check-in is not proof that someone is in danger. For urgent or time-critical help, use
        emergency services or another direct channel.
      </p>
    </LegalSection>

    <LegalSection id="account-and-security" title="Account and security">
      <p>
        Provide an email address you control, keep your sign-in credentials and multi-factor recovery codes private, and
        keep your account information current so verification and service messages can reach you. You are responsible
        for activity through your account and should tell us promptly if you suspect unauthorized access.
      </p>
      <p>You may use RelayVault only if you can legally agree to these terms where you live.</p>
    </LegalSection>

    <LegalSection id="instructions-and-links" title="Instructions and links">
      <p>
        You keep ownership of the content you provide. You are responsible for its accuracy, legality, and having
        permission to share it with the people you choose. Check recipient addresses before sending; RelayVault cannot
        correct an address you entered incorrectly.
      </p>
      <p>
        You authorize RelayVault to host, encrypt, process, display, and transmit your content only as needed to provide
        the features you choose, protect and support the service, and send related service messages.
      </p>
      <p>
        Anyone who obtains an access link may be able to use it until it expires, reaches its opening limit, or is
        revoked. Share links only with people you intend to give access to. Revoking a link prevents future access
        through it; it cannot undo information a recipient has already viewed, copied, or saved.
      </p>
      <p>
        You can revoke or delete a handoff. For a scheduled check-in, you can pause or delete the schedule and remove
        its contacts. Deleting a handoff or schedule disables its links and removes its instructions and attachments
        from active service records. We cannot recall emails already delivered.
      </p>
    </LegalSection>

    <LegalSection id="acceptable-use" title="Acceptable use">
      <p>
        Do not use RelayVault to break the law, threaten or harm people, violate another person's privacy or rights, send
        unwanted messages, distribute malicious content, interfere with the service, or bypass security and access
        controls.
      </p>
      <p>
        We may limit or suspend access when reasonably necessary to protect users or the service, investigate suspected
        abuse, respond to legal requirements, or address a material breach of these terms. Where practical, we will give
        notice and a chance to resolve the issue.
      </p>
    </LegalSection>

    <LegalSection id="availability-and-providers" title="Availability and providers">
      <p>
        Features, email, and scheduled actions may be delayed, interrupted, or unavailable because of maintenance,
        network problems, provider outages, or other events. Keep your own copy of anything important.
      </p>
      <p>
        RelayVault relies on third-party providers for hosting, data storage, email, and sign-in. Their terms and privacy
        practices apply to their services. Google sign-in is optional and also subject to Google's applicable terms and
        policies.
      </p>
    </LegalSection>

    <LegalSection id="ownership-and-changes" title="Ownership and changes">
      <p>
        RelayVault's name, branding, software, and design belong to the service operator or its licensors. These terms
        do not transfer those rights to you.
      </p>
      <p>
        We may change or discontinue features and update these terms as the service changes. We will update the effective
        date and, for material changes, provide notice through the service or by email where appropriate. If you continue
        using RelayVault after updated terms take effect, you agree to them. If you do not agree, stop using the service.
      </p>
    </LegalSection>

    <LegalSection id="disclaimers-and-liability" title="Disclaimers and liability">
      <p>
        RelayVault is provided on an "as available" basis. We do not promise uninterrupted operation, successful email
        delivery, or that a recipient will open or act on an instruction. To the extent permitted by applicable law,
        RelayVault disclaims warranties not expressly stated in these terms.
      </p>
      <p>
        To the extent permitted by applicable law, RelayVault will not be responsible for indirect, incidental, special,
        or consequential loss, or for loss caused by incorrect recipient details, forwarded links, provider or network
        failures, or reliance on the service in an emergency. Nothing in these terms excludes responsibility that
        applicable law does not allow to be excluded.
      </p>
    </LegalSection>

    <LegalSection id="ending-use-and-contact" title="Ending use and contact">
      <p>
        You can stop using RelayVault at any time. Account closure is not self-service; to request it or ask about these
        terms, email <a href="mailto:r8168000@gmail.com">r8168000@gmail.com</a>. We may retain limited records where
        needed for security, legal compliance, or resolving a dispute. See our{' '}
        <a href="/privacy">Privacy policy</a> for information about how we handle personal information.
      </p>
    </LegalSection>
  </LegalLayout>
);
