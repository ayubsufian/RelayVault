import { useLanguage } from '../app/providers/LanguageProvider';
import { LegalLayout, LegalSection, type LegalContentsItem } from '../components/layout/LegalLayout';
import { legalLayoutCopy } from '../lib/legalLayoutCopy';
import { termsCopy } from '../lib/termsCopy';

export const TermsPage = () => {
  const { language } = useLanguage();
  const copy = termsCopy[language];
  const contents: readonly LegalContentsItem[] = [
    { id: 'service', label: copy.sections.service.title },
    { id: 'account-and-security', label: copy.sections.account.title },
    { id: 'instructions-and-links', label: copy.sections.instructions.title },
    { id: 'acceptable-use', label: copy.sections.acceptableUse.title },
    { id: 'availability-and-providers', label: copy.sections.availability.title },
    { id: 'ownership-and-changes', label: copy.sections.ownership.title },
    { id: 'disclaimers-and-liability', label: copy.sections.liability.title },
    { id: 'ending-use-and-contact', label: copy.sections.ending.title },
  ];

  return (
    <LegalLayout
      page="terms"
      pageLanguage={language}
      layoutLabels={legalLayoutCopy[language]}
      title={copy.title}
      introduction={copy.introduction}
      contents={contents}
      effectiveDate={{ dateTime: '2026-12-24', label: copy.effectiveDate }}
    >
      <LegalSection id="service" title={copy.sections.service.title}>
        {copy.sections.service.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="account-and-security" title={copy.sections.account.title}>
        <p>{copy.sections.account.body}</p>
      </LegalSection>

      <LegalSection id="instructions-and-links" title={copy.sections.instructions.title}>
        <p>{copy.sections.instructions.ownership}</p>
        <p>
          {copy.sections.instructions.privacyLead}
          <a href="/privacy">{copy.sections.instructions.privacyLink}</a>
          {copy.sections.instructions.privacyTail}
        </p>
        <p>{copy.sections.instructions.access}</p>
        <p>{copy.sections.instructions.deletion}</p>
      </LegalSection>

      <LegalSection id="acceptable-use" title={copy.sections.acceptableUse.title}>
        {copy.sections.acceptableUse.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="availability-and-providers" title={copy.sections.availability.title}>
        <p>{copy.sections.availability.body}</p>
      </LegalSection>

      <LegalSection id="ownership-and-changes" title={copy.sections.ownership.title}>
        {copy.sections.ownership.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="disclaimers-and-liability" title={copy.sections.liability.title}>
        {copy.sections.liability.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </LegalSection>

      <LegalSection id="ending-use-and-contact" title={copy.sections.ending.title}>
        <p>
          {copy.sections.ending.contactLead}
          <a href="mailto:r8168000@gmail.com">r8168000@gmail.com</a>.
        </p>
      </LegalSection>
    </LegalLayout>
  );
};
