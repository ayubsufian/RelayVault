import { Button } from '../../components/form/Button';
import { Field, TextareaField } from '../../components/form/Field';

export const packetCategories = [
  { value: 'medications', label: 'Medications' },
  { value: 'allergies', label: 'Allergies' },
  { value: 'pet-care', label: 'Pet care' },
  { value: 'home-access', label: 'Home access' },
  { value: 'contacts', label: 'Important contacts' },
  { value: 'care-notes', label: 'Care notes' },
  { value: 'other', label: 'Other' },
] as const;

export type PacketSectionCategory = (typeof packetCategories)[number]['value'];

export interface PacketFileDraft {
  id: string;
  file: File;
}

export interface PacketSectionDraft {
  key: string;
  category: PacketSectionCategory;
  title: string;
  content: string;
  recipientEmails: string[];
  files: PacketFileDraft[];
}

const localId = () => globalThis.crypto.randomUUID();

const emptySection = (): PacketSectionDraft => ({
  key: localId(),
  category: 'other',
  title: '',
  content: '',
  recipientEmails: [],
  files: [],
});

export const validatePacketSections = (
  sections: PacketSectionDraft[],
  recipientEmails: string[],
  required = true,
) => {
  if (!sections.length) return required ? 'Add at least one information section.' : '';
  if (sections.length > 12) return 'Use no more than 12 sections.';

  let totalTextLength = 0;
  let fileCount = 0;
  let fileBytes = 0;
  const covered = new Set<string>();
  for (const section of sections) {
    const title = section.title.trim();
    const content = section.content.trim();
    if (!title || title.length > 80) return 'Give each section a name up to 80 characters.';
    if (!content || content.length > 5_000) return 'Add up to 5,000 characters in each section.';
    if (!section.recipientEmails.length) return 'Choose at least one recipient for every section.';
    if (section.recipientEmails.some((email) => !recipientEmails.includes(email))) {
      return 'Choose recipients from the current recipient list.';
    }
    for (const email of section.recipientEmails) covered.add(email);
    totalTextLength += title.length + content.length;
    for (const item of section.files) {
      fileCount += 1;
      fileBytes += item.file.size;
      if (item.file.size < 1 || item.file.size > 5 * 1024 * 1024) {
        return 'Each attachment must be 5 MB or smaller.';
      }
      if (!/\.(pdf|png|jpe?g)$/i.test(item.file.name)) {
        return 'Attach a PDF, PNG, or JPEG file.';
      }
    }
  }
  if (totalTextLength > 20_000) return 'Keep all section names and text under 20,000 characters total.';
  if (covered.size !== recipientEmails.length) return 'Give every recipient access to at least one section.';
  if (fileCount > 5) return 'Attach no more than 5 files.';
  if (fileBytes > 20 * 1024 * 1024) return 'Keep all attachments under 20 MB total.';
  return '';
};

export const PacketSectionBuilder = ({
  sections,
  recipients,
  onChange,
  error,
  required = true,
  uploadsLocked = false,
}: {
  sections: PacketSectionDraft[];
  recipients: string[];
  onChange: (sections: PacketSectionDraft[]) => void;
  error?: string;
  required?: boolean;
  uploadsLocked?: boolean;
}) => {
  const update = (key: string, changes: Partial<PacketSectionDraft>) => {
    onChange(sections.map((section) => section.key === key ? { ...section, ...changes } : section));
  };

  const addFiles = (section: PacketSectionDraft, files: FileList | null) => {
    if (!files?.length) return;
    const nextFiles = [...section.files, ...Array.from(files).map((file) => ({
      id: localId(),
      file,
    }))];
    update(section.key, { files: nextFiles });
  };

  return (
    <section aria-labelledby="packet-sections-heading" className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="packet-sections-heading" tabIndex={-1} className="font-display text-2xl text-ink focus-visible:outline-2 focus-visible:outline-relay">Information sections</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
            Write only what a contact needs. Each person sees the sections you assign to them.
          </p>
        </div>
        <p className="text-sm text-muted">Up to 12 sections</p>
      </div>

      {!recipients.length && (
        <p className="border-l-2 border-seal pl-4 text-sm leading-6 text-muted">
          Add recipient email addresses before choosing who can see each section.
        </p>
      )}

      {sections.map((section, index) => {
        const id = 'packet-section-' + section.key;
        return (
          <fieldset key={section.key} className="grid gap-4 border-t border-line pt-5">
            <legend className="flex w-full items-center justify-between gap-3 pr-1">
              <span className="font-semibold text-ink">Section {index + 1}</span>
              {!uploadsLocked && (
                <Button
                  size="small"
                  tone="quiet"
                  aria-label={'Remove section ' + (index + 1)}
                  onClick={() => onChange(sections.filter((item) => item.key !== section.key))}
                >
                  Remove
                </Button>
              )}
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label htmlFor={id + '-category'} className="text-sm font-semibold text-ink">Type</label>
                <select
                  id={id + '-category'}
                  value={section.category}
                  disabled={uploadsLocked}
                  onChange={(event) => update(section.key, { category: event.target.value as PacketSectionCategory })}
                  className="min-h-11 rounded-control border border-line bg-white px-3.5 py-2.5 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay disabled:bg-paper"
                >
                  {packetCategories.map((category) => (
                    <option key={category.value} value={category.value}>{category.label}</option>
                  ))}
                </select>
              </div>
              <Field
                id={id + '-title'}
                label="Section name"
                value={section.title}
                onChange={(event) => update(section.key, { title: event.target.value })}
                placeholder="For example, Miso’s daily care"
                maxLength={80}
                required={required && !uploadsLocked}
                disabled={uploadsLocked}
              />
            </div>
            <TextareaField
              id={id + '-content'}
              label="What should this person know?"
              value={section.content}
              onChange={(event) => update(section.key, { content: event.target.value })}
              maxLength={5_000}
              required={required && !uploadsLocked}
              disabled={uploadsLocked}
              hint="Up to 5,000 characters. Stored encrypted."
            />
            <fieldset className="grid gap-2">
              <legend className="text-sm font-semibold text-ink">Who can see this section?</legend>
              {recipients.length === 0 ? (
                <p className="text-sm text-muted">Add recipients above first.</p>
              ) : (
                <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {recipients.map((email, recipientIndex) => {
                    const checkId = id + '-recipient-' + recipientIndex;
                    const checked = section.recipientEmails.includes(email);
                    return (
                      <label key={email} htmlFor={checkId} className="flex min-h-10 items-center gap-2.5 text-sm text-ink">
                        <input
                          id={checkId}
                          type="checkbox"
                          checked={checked}
                          disabled={uploadsLocked}
                          onChange={() => update(section.key, {
                            recipientEmails: checked
                              ? section.recipientEmails.filter((item) => item !== email)
                              : [...section.recipientEmails, email],
                          })}
                          className="h-4 w-4 accent-relay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay"
                        />
                        <span className="break-all">{email}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </fieldset>
            <div className="grid gap-2">
              <label htmlFor={id + '-files'} className="text-sm font-semibold text-ink">Attachments</label>
              <p className="text-sm leading-5 text-muted">Optional. PDF, PNG, or JPEG; up to 5 MB each.</p>
              <input
                id={id + '-files'}
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                disabled={uploadsLocked || !recipients.length}
                onChange={(event) => {
                  addFiles(section, event.currentTarget.files);
                  event.currentTarget.value = '';
                }}
                className="min-h-11 max-w-xl rounded-control border border-line bg-white px-3 py-2 text-sm text-ink file:mr-3 file:rounded-control file:border-0 file:bg-relay-pale file:px-3 file:py-1.5 file:font-semibold file:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-relay disabled:bg-paper"
              />
              {section.files.length > 0 && (
                <ul className="grid gap-2">
                  {section.files.map(({ id: fileId, file }) => (
                    <li key={fileId} className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-seal pl-3 text-sm">
                      <span className="break-all text-ink">{file.name} <span className="text-muted">({(file.size / 1024 / 1024).toFixed(2)} MB)</span></span>
                      <Button
                        size="small"
                        tone="quiet"
                        aria-label={'Remove ' + file.name}
                        onClick={() => update(section.key, {
                          files: section.files.filter((item) => item.id !== fileId),
                        })}
                      >
                        Remove file
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </fieldset>
        );
      })}

      {!uploadsLocked && sections.length < 12 && (
        <div>
          <Button tone="secondary" onClick={() => onChange([...sections, emptySection()])}>
            Add a section
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm leading-5 text-berry">{error}</p>}
    </section>
  );
};
