import { languages } from '../../lib/i18n';
import { useLanguage } from '../../app/providers/LanguageProvider';

export const LanguagePicker = ({ compact = false }: { compact?: boolean }) => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label
      className={[
        'relative inline-flex min-h-10 shrink-0 items-center gap-2 rounded-control border border-line bg-surface px-2.5 text-ink transition-colors hover:border-relay',
        compact ? 'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-relay' : '',
        compact ? 'justify-center' : '',
      ].join(' ')}
      lang={language}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-muted">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 12h17M12 3c2.35 2.45 3.5 5.45 3.5 9S14.35 18.55 12 21c-2.35-2.45-3.5-5.45-3.5-9S9.65 5.45 12 3Z" />
      </svg>
      <span className="sr-only">{t('language')}</span>
      <select
        name="language"
        value={language}
        onChange={(event) => setLanguage(event.currentTarget.value as typeof language)}
        className={[
          'min-w-0 cursor-pointer appearance-none bg-transparent text-sm font-medium text-ink',
          compact
            ? 'absolute inset-0 z-10 h-full w-full opacity-0'
            : 'max-w-36 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay sm:max-w-44',
        ].join(' ')}
      >
        {languages.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
      {compact ? (
        <span aria-hidden="true" className="text-xs font-semibold">{language.toUpperCase()}</span>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-muted">
          <path d="m4 6 4 4 4-4" />
        </svg>
      )}
    </label>
  );
};
