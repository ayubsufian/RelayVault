import type { LanguageCode } from './i18n';

export type LegalLayoutLabels = {
  effectiveDatePrefix: string;
  onThisPage: string;
  footerTagline: string;
  footerNavigation: string;
  privacyPolicy: string;
  termsOfService: string;
  home: string;
};

export const legalLayoutCopy: Record<LanguageCode, LegalLayoutLabels> = {
  en: {
    effectiveDatePrefix: 'Effective date:',
    onThisPage: 'On this page',
    footerTagline: 'RelayVault · Instructions shared with care.',
    footerNavigation: 'Footer navigation',
    privacyPolicy: 'Privacy policy',
    termsOfService: 'Terms of service',
    home: 'Home',
  },
  am: {
    effectiveDatePrefix: 'የሥራ ላይ የዋለበት ቀን፦',
    onThisPage: 'በዚህ ገጽ ላይ',
    footerTagline: 'RelayVault · መመሪያዎች በጥንቃቄ ይጋራሉ።',
    footerNavigation: 'የግርጌ አሰሳ',
    privacyPolicy: 'የግላዊነት መመሪያ',
    termsOfService: 'የአገልግሎት ውሎች',
    home: 'መነሻ',
  },
  om: {
    effectiveDatePrefix: 'Guyyaa hojii irra oole:',
    onThisPage: 'Fuula kana irratti',
    footerTagline: 'RelayVault · Qajeelfamni of eeggannoodhaan qoodame.',
    footerNavigation: 'Qajeelcha jala fuulaa',
    privacyPolicy: 'Imaammata iccitii',
    termsOfService: 'Ulaagaalee tajaajilaa',
    home: 'Fuula jalqabaa',
  },
  ti: {
    effectiveDatePrefix: 'ዝጸንዓሉ ዕለት፦',
    onThisPage: 'ኣብዚ ገጽ',
    footerTagline: 'RelayVault · መምርሒታት ብጥንቃቐ ይካፈሉ።',
    footerNavigation: 'ናይ ታሕተዋይ ገጽ ምምራሕ',
    privacyPolicy: 'ናይ ብሕትውና መምርሒ',
    termsOfService: 'ውዕላት ኣገልግሎት',
    home: 'መበገሲ ገጽ',
  },
};
