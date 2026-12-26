import { Button } from '../form/Button';
import { useTheme } from '../../app/providers/ThemeProvider';
import { useLanguage } from '../../app/providers/LanguageProvider';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const { language, t } = useLanguage();
  const action = theme === 'dark' ? t('switchToLight') : t('switchToDark');

  return (
    <Button
      lang={language}
      tone="quiet"
      size="icon"
      aria-label={action}
      title={action}
      onClick={toggleTheme}
      className="shrink-0 text-muted hover:bg-paper hover:text-ink"
    >
      {theme === 'dark' ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <circle cx="12" cy="12" r="3.75" />
          <path d="M12 2.75v1.5M12 19.75v1.5M21.25 12h-1.5M4.25 12h-1.5M18.54 5.46l-1.06 1.06M6.52 17.48l-1.06 1.06m13.08 0-1.06-1.06M6.52 6.52 5.46 5.46" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
          <path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.5 8.5 0 1 0 20.2 15.2Z" />
        </svg>
      )}
    </Button>
  );
};
