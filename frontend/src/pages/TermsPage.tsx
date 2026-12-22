import { LegalLayout, LegalSection } from '../components/layout/LegalLayout';

export const TermsPage = () => (
  <LegalLayout
    page="terms"
    title="Terms of Service"
    introduction="These terms cover your use of RelayVault to prepare instructions, send access links, and arrange scheduled check-ins. By creating an account or using the service, you agree to these terms."
  >
    <LegalSection title="The service">
      <p>RelayVault lets you prepare instructions for people you trust, choose recipients and access limits, and deliver links by email. It also offers scheduled check-ins that can alert selected contacts and release instructions after a configured missed-check-in and grace period.</p>
      <p>RelayVault is a communication and planning tool. It is not an emergency-response, medical, safety-monitoring, or guaranteed-delivery service. A missed check-in is not proof that someone is in danger. Do not rely on RelayVault for urgent help or a time-critical outcome.</p>
    </LegalSection>

    <LegalSection title="Your account and security">
      <p>Provide an email address you control and keep your sign-in credentials and multi-factor recovery codes private. You are responsible for activity through your account and for telling us promptly if you believe it has been accessed without permission.</p>
      <p>You may use RelayVault only if you can legally agree to these terms where you live. Keep your account information current so verification and service messages can reach you.</p>
    </LegalSection>

    <LegalSection title="Instructions, recipients, and access links">
      <p>You keep ownership of the content you provide. You are responsible for its accuracy, legality, and appropriateness, and for having permission to use and share it. Check every recipient address before sending; RelayVault cannot correct an address you entered incorrectly.</p>
      <p>You authorize RelayVault to host, encrypt, process, display, and transmit your content only as needed to operate the features you choose, protect the service, and provide support. You also authorize RelayVault to send the related service emails to the addresses you enter.</p>
      <p>Access links act like keys: anyone who obtains a link may be able to open it until its configured opening limit or expiry is reached, or you revoke it. Do not forward links unless you intend to give the forwarded person access. RelayVault cannot recall information a recipient has already viewed, copied, or saved.</p>
      <p>You can revoke or delete a handoff. For a scheduled check-in, you can pause or delete its instructions and remove contacts. Deletion disables associated access links, but it cannot recall emails already delivered or content already viewed.</p>
    </LegalSection>

    <LegalSection title="Acceptable use">
      <p>Do not use RelayVault to break the law, threaten or harm people, violate another person’s privacy or rights, distribute malicious content, send unwanted messages, interfere with the service, or bypass its security and access controls. Do not submit content you are not allowed to share with the people you name.</p>
      <p>We may limit or suspend access when reasonably necessary to protect users or the service, investigate suspected abuse, respond to legal requirements, or address a material breach of these terms. Where practical, we will give you notice and a chance to resolve the issue.</p>
    </LegalSection>

    <LegalSection title="Service availability and third parties">
      <p>We work to keep RelayVault available, but features, emails, and scheduled actions can be delayed, interrupted, or unavailable because of maintenance, network problems, provider outages, or other events. Keep your own copy of anything important and use another channel for urgent communication.</p>
      <p>RelayVault relies on third-party hosting, database, email, and identity services. Their services may have separate terms and privacy practices. Google sign-in is optional; using it is also subject to Google’s applicable terms and policies.</p>
    </LegalSection>

    <LegalSection title="RelayVault’s rights and changes">
      <p>RelayVault and its branding, software, and design belong to the service operator or its licensors. These terms do not transfer those rights to you.</p>
      <p>We may change or discontinue features. We may update these terms as the service changes. We will update the effective date and provide notice of material changes through the service or by email where appropriate. If you continue using RelayVault after an update takes effect, you agree to the updated terms; if you do not agree, stop using the service.</p>
    </LegalSection>

    <LegalSection title="Disclaimers and limits">
      <p>RelayVault is provided on an available basis. We do not promise uninterrupted operation, successful email delivery, or that a recipient will open or act on an instruction. To the extent permitted by applicable law, RelayVault disclaims warranties not expressly stated in these terms.</p>
      <p>To the extent permitted by applicable law, RelayVault will not be responsible for indirect, incidental, special, or consequential loss, or for loss caused by incorrect recipient details, forwarded links, provider or network failures, or reliance on the service in an emergency. Nothing in these terms excludes responsibility that applicable law does not allow to be excluded.</p>
    </LegalSection>

    <LegalSection title="Ending use and contacting us">
      <p>You can stop using RelayVault at any time and delete your instructions and schedules in the app. To request account closure, contact us. We may retain limited records where needed for security, legal compliance, or resolving a dispute.</p>
      <p>Questions about these terms: RelayVault · <strong>[REPLACE BEFORE PUBLIC LAUNCH: add a monitored public support email address]</strong>.</p>
    </LegalSection>
  </LegalLayout>
);
