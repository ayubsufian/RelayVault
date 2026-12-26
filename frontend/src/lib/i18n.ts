export const languages = [
  { code: 'am', name: 'አማርኛ' },
  { code: 'om', name: 'Afaan Oromoo' },
  { code: 'ti', name: 'ትግርኛ' },
  { code: 'en', name: 'English' },
] as const;

export type LanguageCode = (typeof languages)[number]['code'];

const english = {
  language: 'Language',
  signIn: 'Sign in',
  signOut: 'Sign out',
  accountNavigation: 'Account navigation',
  footerNavigation: 'Footer navigation',
  skipToMain: 'Skip to main content',
  switchToLight: 'Switch to light mode',
  switchToDark: 'Switch to dark mode',
  instructions: 'Instructions',
  account: 'Account',
  yourAccount: 'Your account',
  mainNavigation: 'Main navigation',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  homeTitle: 'A note, held for the right moment.',
  homeMetaTitle: 'RelayVault — Private instructions, shared with care',
  homeMetaDescription: 'Prepare private instructions for people you trust and choose how to share them.',
  homeDescription:
    'Prepare instructions for people you trust, then share them directly or set a check-in that can release them if you miss it.',
  createAccount: 'Create an account',
  howItWorks: 'How it works',
  prepareInstructions: 'Prepare instructions',
  prepareInstructionsDetail: 'Write a note and add any attachments.',
  setAccess: 'Set access',
  setAccessDetail: 'Choose recipients, an opening limit, and an expiry.',
  shareByEmail: 'Share by email',
  shareByEmailDetail: 'Each recipient gets a time-limited link.',
  scheduledCheckIns: 'Scheduled check-ins',
  scheduledCheckInsDetail:
    'A schedule becomes active after at least one trusted contact confirms their email address. If you miss a check-in, RelayVault can send reminders during the grace period. If you do not check in before it ends, RelayVault can alert confirmed contacts with time-limited links to your instructions.',
  missedCheckInDisclaimer:
    'A missed check-in is not proof of an emergency; RelayVault is not an emergency-response service.',
  encryptionAndPrivacy: 'Encryption and privacy',
  encryptionAndPrivacyDetail:
    'Instruction and attachment contents are encrypted before storage. RelayVault can decrypt them to provide the service, so this is not end-to-end encryption.',
  privacyPolicy: 'Privacy policy',
  sharedWithCare: 'Shared with care.',
  termsOfService: 'Terms of service',
} as const;

export type MessageKey = keyof typeof english;

type TranslationCatalog = Record<MessageKey, string>;

const translations: Record<Exclude<LanguageCode, 'en'>, TranslationCatalog> = {
  am: {
    language: 'ቋንቋ',
    signIn: 'ግባ',
    signOut: 'ውጣ',
    accountNavigation: 'የመለያ አሰሳ',
    footerNavigation: 'የግርጌ አሰሳ',
    skipToMain: 'ወደ ዋናው ይዘት ዝለል',
    switchToLight: 'ወደ ብርሃን ገጽታ ቀይር',
    switchToDark: 'ወደ ጨለማ ገጽታ ቀይር',
    instructions: 'መመሪያዎች',
    account: 'መለያ',
    yourAccount: 'የእርስዎ መለያ',
    mainNavigation: 'ዋና አሰሳ',
    collapseSidebar: 'የጎን ምናሌውን አጥፋ',
    expandSidebar: 'የጎን ምናሌውን ክፈት',
    homeTitle: 'ማስታወሻ፣ በትክክለኛው ጊዜ የሚደርስ።',
    homeMetaTitle: 'RelayVault — ለምታምኗቸው ሰዎች የሚዘጋጅ የግል መመሪያ',
    homeMetaDescription: 'ለምታምኗቸው ሰዎች የግል መመሪያ ያዘጋጁና እንዴት እንደሚጋሩ ይምረጡ።',
    homeDescription:
      'ለምታምኗቸው ሰዎች መመሪያ ያዘጋጁ፣ በቀጥታ ያጋሩ፣ ወይም ካልገቡ መመሪያዎቹ እንዲለቀቁ የጊዜ ማረጋገጫ ያዘጋጁ።',
    createAccount: 'መለያ ይፍጠሩ',
    howItWorks: 'አሰራሩ',
    prepareInstructions: 'መመሪያ ያዘጋጁ',
    prepareInstructionsDetail: 'ማስታወሻ ይጻፉና አባሪዎችን ይጨምሩ።',
    setAccess: 'የመዳረሻ ደንብ ያዘጋጁ',
    setAccessDetail: 'ተቀባዮችን፣ የመክፈቻ ገደብንና የሚያበቃበትን ጊዜ ይምረጡ።',
    shareByEmail: 'በኢሜይል ያጋሩ',
    shareByEmailDetail: 'እያንዳንዱ ተቀባይ ጊዜው የተገደበ አገናኝ ይቀበላል።',
    scheduledCheckIns: 'በጊዜ የሚደረጉ ማረጋገጫዎች',
    scheduledCheckInsDetail:
      'ቢያንስ አንድ የሚታመን እውቂያ ኢሜይሉን ካረጋገጠ በኋላ መርሃ ግብሩ ይጀምራል። ማረጋገጫ ካመለጠዎት RelayVault በተጨማሪ ጊዜው ውስጥ ማስታወሻ ሊልክ ይችላል። ያ ጊዜ ከማለቁ በፊት ካላረጋገጡ፣ RelayVault ለተረጋገጡ እውቂያዎች ወደ መመሪያዎችዎ የሚወስድ ጊዜው የተገደበ አገናኝ ሊልክ ይችላል።',
    missedCheckInDisclaimer:
      'ማረጋገጫ ማምለጥ ድንገተኛ አደጋ መኖሩን አያረጋግጥም። RelayVault የድንገተኛ አደጋ ምላሽ አገልግሎት አይደለም።',
    encryptionAndPrivacy: 'ምስጠራና ግላዊነት',
    encryptionAndPrivacyDetail:
      'የመመሪያና የአባሪ ይዘቶች ከመቀመጣቸው በፊት ይመሰጠራሉ። አገልግሎቱን ለማቅረብ RelayVault ይዘቱን መፍታት ይችላል። ስለዚህ ይህ ከመጨረሻ እስከ መጨረሻ የሚደረግ ምስጠራ አይደለም።',
    privacyPolicy: 'የግላዊነት መመሪያ',
    sharedWithCare: 'በጥንቃቄ የተጋራ።',
    termsOfService: 'የአገልግሎት ውሎች',
  },
  om: {
    language: 'Afaan',
    signIn: 'Seeni',
    signOut: 'Ba’i',
    accountNavigation: 'Qajeelcha herregaa',
    footerNavigation: 'Qajeelcha jala fuulaa',
    skipToMain: 'Gara qabiyyee ijoo darbii',
    switchToLight: 'Gara bifa ifaatti jijjiiri',
    switchToDark: 'Gara bifa dukkanaatti jijjiiri',
    instructions: 'Qajeelfamoota',
    account: 'Herrega',
    yourAccount: 'Herrega kee',
    mainNavigation: 'Qajeelcha ijoo',
    collapseSidebar: 'Qajeelcha cinaa cufi',
    expandSidebar: 'Qajeelcha cinaa bani',
    homeTitle: 'Ergaa yeroo sirrii eeggate.',
    homeMetaTitle: 'RelayVault — Qajeelfama dhuunfaa, namoota amanamoo waliin qoodame',
    homeMetaDescription: 'Namoota amanamoo ta’aniif qajeelfama dhuunfaa qopheessi, akkamitti akka qooddus filadhu.',
    homeDescription:
      'Namoota amanamoo ta’aniif qajeelfama qopheessi, kallattiin qoodi, yookaan yeroo mirkaneessaa yoo dhiiste qajeelfamni akka kennamu qindeessi.',
    createAccount: 'Herrega uumi',
    howItWorks: 'Akkaataa itti hojjetu',
    prepareInstructions: 'Qajeelfama qopheessi',
    prepareInstructionsDetail: 'Ergaa barreessi, faayiloota dabalataas itti dabali.',
    setAccess: 'Eeyyama qindeessi',
    setAccessDetail: 'Fudhattoota, daangaa banuu fi yeroo dhumuu filadhu.',
    shareByEmail: 'Imeeliidhaan qoodi',
    shareByEmailDetail: 'Fudhattoonni hundi hidhaa yeroo murtaa’e qabu argatu.',
    scheduledCheckIns: 'Yeroo murtaa’etti mirkaneessuu',
    scheduledCheckInsDetail:
      'Namni amanamaan tokko yoo xiqqaate teessoo imeelii isaa erga mirkaneessee booda sagantaan hojii jalqaba. Mirkaneessuu yoo dhiiste, RelayVault yeroo eeggannoo keessatti yaadachiisa erguu danda’a. Yeroon sun osoo hin xumuramin mirkaneessuu yoo baatte, RelayVault namoota mirkaneessanitti hidhaa yeroo murtaa’e qabu erguun qajeelfama kee argamsiisuu danda’a.',
    missedCheckInDisclaimer:
      'Mirkaneessuu dhiisuun hatattamummaa hin mirkaneessu; RelayVault tajaajila deebii hatattamaa miti.',
    encryptionAndPrivacy: 'Iccitii fi eegumsa odeeffannoo',
    encryptionAndPrivacyDetail:
      'Qabiyyeen qajeelfamootaa fi faayiloota dabalataa kuusuu dura iccitiidhaan eegama. Tajaajila kennuuf RelayVault qabiyyee kana hiikuu danda’a. Kanaaf iccitiin kun dhuma irraa gara dhumaatti miti.',
    privacyPolicy: 'Imaammata iccitii',
    sharedWithCare: 'Of eeggannoodhaan qoodame.',
    termsOfService: 'Ulaagaalee tajaajilaa',
  },
  ti: {
    language: 'ቋንቋ',
    signIn: 'እቶ',
    signOut: 'ውጻእ',
    accountNavigation: 'ናይ ኣካውንት ኣሰሳ',
    footerNavigation: 'ናይ ታሕተዋይ ኣሰሳ',
    skipToMain: 'ናብ ቀንዲ ትሕዝቶ ዝለል',
    switchToLight: 'ናብ ብሩህ መልክዕ ቀይር',
    switchToDark: 'ናብ ጸልማት መልክዕ ቀይር',
    instructions: 'መምርሒታት',
    account: 'ኣካውንት',
    yourAccount: 'ኣካውንትካ',
    mainNavigation: 'ቀንዲ ኣሰሳ',
    collapseSidebar: 'ጎናዊ ምናሌ ዕጸ',
    expandSidebar: 'ጎናዊ ምናሌ ክፈት',
    homeTitle: 'መልእኽቲ፣ ኣብ ትኽክለኛ ግዜ ዝበጽሕ።',
    homeMetaTitle: 'RelayVault — ንእትኣምኖም ሰባት ዝተዳለወ ብሕታዊ መምርሒ',
    homeMetaDescription: 'ንእትኣምኖም ሰባት ብሕታዊ መምርሒ ኣዳሉ፣ ከመይ ጌርካ ከም እትካፍሎ ድማ ምረጽ።',
    homeDescription:
      'ንእትኣምኖም ሰባት መምርሒታት ኣዳሉ፣ ብቐጥታ ኣካፍሎም፣ ወይ እንተዘይተረጋጊጽካ ክወጽኡ ዝኽእሉ ናይ ምርግጋጽ ግዜ መድብ።',
    createAccount: 'ኣካውንት ፍጠር',
    howItWorks: 'ኣሰራርሓኡ',
    prepareInstructions: 'መምርሒታት ኣዳሉ',
    prepareInstructionsDetail: 'መልእኽቲ ጽሓፍ፣ ወሰኽቲ ፋይላት ድማ ኣክል።',
    setAccess: 'መዳረሻ ምረጽ',
    setAccessDetail: 'ተቐበልቲ፣ ገደብ ምኽፋትን ግዜ ምውዳእን ምረጽ።',
    shareByEmail: 'ብኢመይል ኣካፍል',
    shareByEmailDetail: 'ነፍሲ ወከፍ ተቐባሊ ግዜኡ ዝተወሰነ መላግቦ ይቕበል።',
    scheduledCheckIns: 'ብግዜ ዝግበር ምርግጋጽ',
    scheduledCheckInsDetail:
      'ሓደ ዝእመን ርክብ እንተወሓደ ኢመይሉ ምስ ኣረጋገጸ መደብ ስራሕ ይጅምር። ምርግጋጽ እንተረሲዕካ፣ RelayVault ኣብ ግዜ ምጽባይ መዘኻኸሪ ክልእኽ ይኽእል። እቲ ግዜ ቅድሚ ምውዳኡ እንተዘይኣረጋጊጽካ፣ RelayVault ንዝተረጋገጹ ርክባትካ ናብ መምርሒታትካ ዘእቱ ግዜኡ ዝተወሰነ መላግቦ ክልእኽ ይኽእል።',
    missedCheckInDisclaimer:
      'ምርግጋጽ ምስኣን ህጹጽ ሓደጋ ከምዘሎ ኣየረጋግጽን። RelayVault ናይ ህጹጽ ምላሽ ኣገልግሎት ኣይኮነን።',
    encryptionAndPrivacy: 'ምስጠራን ብሕትውናን',
    encryptionAndPrivacyDetail:
      'ትሕዝቶ መምርሒታትን ወሰኽቲ ፋይላትን ቅድሚ ምኽዛኑ ይስጠሩ። ኣገልግሎት ንምሃብ RelayVault ነቲ ትሕዝቶ ክፈትሖ ይኽእል። ስለዚ ካብ መወዳእታ ናብ መወዳእታ ዝግበር ምስጠራ ኣይኮነን።',
    privacyPolicy: 'ናይ ብሕትውና መምርሒ',
    sharedWithCare: 'ብጥንቃቐ ተኻፊሉ።',
    termsOfService: 'ውዕላት ኣገልግሎት',
  },
};

export const translate = (language: LanguageCode, key: MessageKey): string =>
  language === 'en' ? english[key] : translations[language][key] ?? english[key];
