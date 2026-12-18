type AttachmentActionIconName = 'preview' | 'hide-preview' | 'download' | 'loading';

export const AttachmentActionIcon = ({ name }: { name: AttachmentActionIconName }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    className={'h-5 w-5 ' + (name === 'loading' ? 'animate-spin motion-reduce:animate-none' : '')}
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.8"
  >
    {name === 'loading' ? (
      <>
        <circle cx="12" cy="12" r="9" strokeOpacity="0.25" strokeWidth="2" />
        <path d="M21 12a9 9 0 0 0-9-9" strokeWidth="2" />
      </>
    ) : name === 'download' ? (
      <>
        <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
        <path d="M5 16v4h14v-4" />
      </>
    ) : (
      <>
        <path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="2.7" />
        {name === 'hide-preview' && <path d="m4 4 16 16" />}
      </>
    )}
  </svg>
);
