import { useLanguage } from '../app/providers/LanguageProvider';
import { LegalLayout, LegalSection, type LegalContentsItem } from '../components/layout/LegalLayout';
import { legalLayoutCopy } from '../lib/legalLayoutCopy';
import { privacyCopy } from '../lib/privacyCopy';

export const PrivacyPage = () => {
  const { language } = useLanguage();
  const copy = privacyCopy[language];
  const contents: readonly LegalContentsItem[] = [
    { id: 'policy-scope', label: copy.sections.scope.title },
    { id: 'information-we-collect', label: copy.sections.information.title },
    { id: 'cookies-and-browser-storage', label: copy.sections.storage.title },
    { id: 'how-we-use-information', label: copy.sections.use.title },
    { id: 'content-protection', label: copy.sections.protection.title },
    { id: 'google-sign-in', label: copy.sections.google.title },
    { id: 'when-we-share-information', label: copy.sections.sharing.title },
    { id: 'retention-and-deletion', label: copy.sections.retention.title },
    { id: 'your-choices', label: copy.sections.choices.title },
    { id: 'security', label: copy.sections.security.title },
    { id: 'children', label: copy.sections.children.title },
    { id: 'changes-and-contact', label: copy.sections.changes.title },
  ];

  return (
    <LegalLayout
      page="privacy"
      pageLanguage={language}
      layoutLabels={legalLayoutCopy[language]}
      title={copy.title}
      introduction={copy.introduction}
      contents={contents}
      effectiveDate={{ dateTime: '2026-12-24', label: copy.effectiveDate }}
    >
      <LegalSection id="policy-scope" title={copy.sections.scope.title}>
        <p>{copy.sections.scope.body}</p>
      </LegalSection>

      <LegalSection id="information-we-collect" title={copy.sections.information.title}>
        <dl className="divide-y divide-line">
          {copy.sections.information.items.map(({ label, description }) => (
            <div
              key={label}
              className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4"
            >
              <dt className="text-sm font-semibold leading-6 text-ink">{label}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </LegalSection>

      <LegalSection id="cookies-and-browser-storage" title={copy.sections.storage.title}>
        {copy.sections.storage.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="how-we-use-information" title={copy.sections.use.title}>
        <p>{copy.sections.use.body}</p>
      </LegalSection>

      <LegalSection id="content-protection" title={copy.sections.protection.title}>
        <p>{copy.sections.protection.introduction}</p>
        <aside
          className="rounded-panel border border-seal/50 bg-seal-pale px-4 py-3 text-ink"
          aria-label={copy.sections.protection.noteLabel}
        >
          <p className="text-sm font-semibold leading-6">{copy.sections.protection.note}</p>
        </aside>
        <p>{copy.sections.protection.details}</p>
      </LegalSection>

      <LegalSection id="google-sign-in" title={copy.sections.google.title}>
        <p>{copy.sections.google.introduction}</p>
        <p>
          {copy.sections.google.policyLead}
          <a href="https://developers.google.com/terms/api-services-user-data-policy">
            {copy.sections.google.policyLink}
          </a>
          {copy.sections.google.policyTail}
        </p>
      </LegalSection>

      <LegalSection id="when-we-share-information" title={copy.sections.sharing.title}>
        <ul className="space-y-3">
          {copy.sections.sharing.items.map(({ label, description }) => (
            <li key={label}>
              <strong>{label}:</strong> {description}
            </li>
          ))}
        </ul>
        <p>{copy.sections.sharing.conclusion}</p>
      </LegalSection>

      <LegalSection id="retention-and-deletion" title={copy.sections.retention.title}>
        {copy.sections.retention.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="your-choices" title={copy.sections.choices.title}>
        {copy.sections.choices.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="security" title={copy.sections.security.title}>
        <p>{copy.sections.security.body}</p>
      </LegalSection>

      <LegalSection id="children" title={copy.sections.children.title}>
        <p>{copy.sections.children.body}</p>
      </LegalSection>

      <LegalSection id="changes-and-contact" title={copy.sections.changes.title}>
        <p>{copy.sections.changes.update}</p>
        <p>
          {copy.sections.changes.contactLead}
          <a href="mailto:r8168000@gmail.com">r8168000@gmail.com</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  );
};
