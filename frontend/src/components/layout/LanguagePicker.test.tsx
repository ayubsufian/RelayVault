import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LanguageProvider, useLanguage } from '../../app/providers/LanguageProvider';
import { LanguagePicker } from './LanguagePicker';

const LanguageProbe = () => {
  const { language, t } = useLanguage();
  return (
    <>
      <output>{language}</output>
      <p>{t('signIn')}</p>
      <LanguagePicker />
    </>
  );
};

describe('LanguagePicker', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'en';
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'en';
  });

  it('offers all four languages with their own language names', () => {
    render(
      <LanguageProvider>
        <LanguagePicker />
      </LanguageProvider>,
    );

    const select = screen.getByLabelText('Language');
    expect((select as HTMLSelectElement).value).toBe('en');
    expect(screen.getByRole('option', { name: 'አማርኛ' }).getAttribute('lang')).toBe('am');
    expect(screen.getByRole('option', { name: 'Afaan Oromoo' }).getAttribute('lang')).toBe('om');
    expect(screen.getByRole('option', { name: 'ትግርኛ' }).getAttribute('lang')).toBe('ti');
    expect(screen.getByRole('option', { name: 'English' }).getAttribute('lang')).toBe('en');
  });

  it('changes translations, document language, and saved preference immediately', async () => {
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>,
    );

    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'am' } });

    expect(screen.getByText('ግባ')).toBeTruthy();
    expect(screen.getByText('am')).toBeTruthy();
    expect(window.localStorage.getItem('relayvault.language')).toBe('am');
    await waitFor(() => expect(document.documentElement.lang).toBe('am'));
  });

  it('restores a supported preference and falls back to English for invalid storage', async () => {
    window.localStorage.setItem('relayvault.language', 'ti');
    const { unmount } = render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>,
    );

    expect(screen.getByText('ti')).toBeTruthy();
    expect(screen.getByText('እቶ')).toBeTruthy();
    await waitFor(() => expect(document.documentElement.lang).toBe('ti'));
    unmount();

    window.localStorage.setItem('relayvault.language', 'fr');
    render(
      <LanguageProvider>
        <LanguageProbe />
      </LanguageProvider>,
    );

    expect(screen.getByText('en')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
  });
});
