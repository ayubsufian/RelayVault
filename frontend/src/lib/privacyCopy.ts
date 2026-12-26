import type { LanguageCode } from './i18n';

type InformationItem = { label: string; description: string };
type SharingItem = { label: string; description: string };

export type PrivacyCopy = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  introduction: string;
  effectiveDate: string;
  layout: {
    effectiveDatePrefix: string;
    onThisPage: string;
    footerTagline: string;
    footerNavigation: string;
    privacyPolicy: string;
    termsOfService: string;
    home: string;
  };
  sections: {
    scope: { title: string; body: string };
    information: { title: string; items: readonly InformationItem[] };
    storage: { title: string; paragraphs: readonly string[] };
    use: { title: string; body: string };
    protection: { title: string; introduction: string; noteLabel: string; note: string; details: string };
    google: {
      title: string;
      introduction: string;
      policyLead: string;
      policyLink: string;
      policyTail: string;
    };
    sharing: { title: string; items: readonly SharingItem[]; conclusion: string };
    retention: { title: string; paragraphs: readonly string[] };
    choices: { title: string; paragraphs: readonly string[] };
    security: { title: string; body: string };
    children: { title: string; body: string };
    changes: { title: string; update: string; contactLead: string };
  };
};

export const privacyCopy: Record<LanguageCode, PrivacyCopy> = {
  en: {
    metaTitle: 'Privacy policy | RelayVault',
    metaDescription: 'Learn what RelayVault collects, how it uses and protects information, and the choices available to you.',
    title: 'Privacy policy',
    introduction: 'This policy explains how RelayVault uses your information and the choices you have.',
    effectiveDate: '24 December 2026',
    layout: {
      effectiveDatePrefix: 'Effective date:',
      onThisPage: 'On this page',
      footerTagline: 'RelayVault · Instructions shared with care.',
      footerNavigation: 'Footer navigation',
      privacyPolicy: 'Privacy policy',
      termsOfService: 'Terms of service',
      home: 'Home',
    },
    sections: {
      scope: {
        title: 'About this policy',
        body: 'This policy covers the RelayVault website, accounts, handoffs, and scheduled check-ins.',
      },
      information: {
        title: 'Information we collect',
        items: [
          {
            label: 'Account and sign-in',
            description:
              'Email address, optional name, password hash, email-verification status, session records, and account timestamps. If you add a profile picture, we store it with your account. If you enable multi-factor authentication, we store an encrypted authenticator secret and hashed recovery codes.',
          },
          {
            label: 'Handoffs',
            description: 'Titles, recipient email addresses, opening limits, expiry settings, status and event times, instruction content, and attachments.',
          },
          {
            label: 'Scheduled check-ins',
            description:
              'Your cadence, time and time zone, grace and reminder settings, contact email addresses, status, and the instructions and attachments that may be released if the schedule reaches its release condition.',
          },
          {
            label: 'Security and service records',
            description:
              'Request identifiers, account identifiers where applicable, actions and routes, response status, timestamps, and source IP addresses in the security audit log. Handoff event records can include browser details and a keyed hash of an IP address. Service email records include recipient addresses and delivery status.',
          },
        ],
      },
      storage: {
        title: 'Cookies and browser storage',
        paragraphs: [
          'Essential cookies support sign-in, account linking, and reauthentication.',
          'Local storage saves your theme and sidebar preferences. Session storage may hold temporary sign-in information or an email address while you complete an email change.',
        ],
      },
      use: {
        title: 'How we use information',
        body:
          'We use your information to manage and secure accounts, operate the handoffs and check-ins you create, send service messages, respond to support requests, prevent abuse, and maintain the service. We do not sell personal information or use it for advertising.',
      },
      protection: {
        title: 'How content is protected',
        introduction:
          'RelayVault encrypts instruction content and attachment contents in the application before saving them to the database. The service can decrypt that content to show it to you and deliver it to the recipients you choose.',
        noteLabel: 'Encryption detail',
        note: 'This is application-level encryption, not end-to-end encryption.',
        details:
          'Titles, recipient and contact email addresses, schedules, access settings, and status information are operational data and are not all encrypted in the same way as instruction content. Emails to recipients can include a handoff title and access link.',
      },
      google: {
        title: 'Google sign-in',
        introduction:
          'If you choose Google sign-in or link a Google account, we receive a Google account identifier, verified email address, and name if Google provides it. We do not request access to Gmail, Google Drive, contacts, or calendar data.',
        policyLead: 'We use Google identity information for sign-in, account linking, and account security, in accordance with the ',
        policyLink: 'Google API Services User Data Policy',
        policyTail: '.',
      },
      sharing: {
        title: 'When we share information',
        items: [
          {
            label: 'People you choose',
            description:
              'RelayVault sends messages and links to the recipient and check-in contact email addresses you provide. Anyone who obtains a link may be able to use it until its opening limit or expiry is reached, or you revoke it.',
          },
          {
            label: 'Service providers',
            description:
              'Vercel serves the frontend; Railway runs the API; MongoDB Atlas provides the database; Upstash provides Redis-based rate limiting and operational data; Brevo sends transactional email; and Google provides Google sign-in. These providers process information as needed to provide their services.',
          },
          {
            label: 'Safety and legal reasons',
            description:
              'Information may be disclosed when reasonably needed to respond to a valid legal request, protect users or the service, investigate abuse, or enforce the terms.',
          },
        ],
        conclusion:
          'Service providers may process information outside your country under their service terms and any applicable data transfer safeguards.',
      },
      retention: {
        title: 'Retention and deletion',
        paragraphs: [
          'Account information remains while the account is active. Handoffs and scheduled check-ins stay in your account until you delete them; their links can be revoked or expire earlier. A handoff link also stops working when its opening limit is reached. Check-in release links are valid for up to 72 hours and may be revoked sooner. Link expiry does not delete the handoff or scheduled check-in. Handoff attachments expire with the handoff. Scheduled check-in attachments remain until you remove them or delete the schedule.',
          'Security audit records expire after 365 days. Completed email delivery records expire 30 days after completion. Sessions and short-lived sign-in, verification, and reset records expire at their set times. Database cleanup may happen after these expiry times.',
          'Copies in service-provider backups may remain under the providers’ retention schedules.',
        ],
      },
      choices: {
        title: 'Your choices and requests',
        paragraphs: [
          'In the app, you can update account details, remove your profile picture, revoke links, delete instructions, and change or pause a scheduled check-in. Account deletion is not self-service. To request account closure or access, correction, or deletion of personal information, use the contact address below. We may verify your identity before handling a request.',
          'You can remove RelayVault’s access in your Google Account settings. This does not delete your RelayVault account.',
        ],
      },
      security: {
        title: 'Security',
        body:
          'We use encrypted connections, password hashing, limited session lifetimes, and security logging. No online service can guarantee complete security, so keep your account credentials and private links confidential.',
      },
      children: {
        title: "Children's privacy",
        body:
          'RelayVault is not designed for children below the minimum age required to use an online service in their location. If you believe a child has provided personal information, contact us using the address below.',
      },
      changes: {
        title: 'Changes and contact',
        update:
          'We may update this policy as RelayVault or its data practices change. We will update the effective date and, for material changes, provide notice through the service or by email where appropriate.',
        contactLead: 'For privacy questions or requests, email ',
      },
    },
  },
  am: {
    metaTitle: 'የግላዊነት መመሪያ | RelayVault',
    metaDescription: 'RelayVault ምን መረጃ እንደሚሰበስብ፣ እንዴት እንደሚጠቀምበትና እንደሚጠብቀው፣ እንዲሁም ያሉዎትን ምርጫዎች ይወቁ።',
    title: 'የግላዊነት መመሪያ',
    introduction: 'ይህ መመሪያ RelayVault መረጃዎን እንዴት እንደሚጠቀምበትና ያሉዎትን ምርጫዎች ያብራራል።',
    effectiveDate: '24 ዲሴምበር 2026',
    layout: {
      effectiveDatePrefix: 'የሥራ ላይ የዋለበት ቀን፦',
      onThisPage: 'በዚህ ገጽ ላይ',
      footerTagline: 'RelayVault · መመሪያዎች በጥንቃቄ ይጋራሉ።',
      footerNavigation: 'የግርጌ አሰሳ',
      privacyPolicy: 'የግላዊነት መመሪያ',
      termsOfService: 'የአገልግሎት ውሎች',
      home: 'መነሻ',
    },
    sections: {
      scope: {
        title: 'ስለዚህ መመሪያ',
        body: 'ይህ መመሪያ የRelayVault ድረ ገጽን፣ መለያዎችን፣ የመመሪያ ማስተላለፊያዎችን እና በጊዜ የታቀዱ ማረጋገጫዎችን ይመለከታል።',
      },
      information: {
        title: 'የምንሰበስበው መረጃ',
        items: [
          {
            label: 'መለያ እና መግቢያ',
            description:
              'የኢሜይል አድራሻ፣ አማራጭ ስም፣ በሀሽ የተቀየረ የይለፍ ቃል፣ የኢሜይል ማረጋገጫ ሁኔታ፣ የክፍለ ጊዜ መዝገቦች እና የመለያ ጊዜ ማህተሞች። የመገለጫ ፎቶ ካከሉ፣ ከመለያዎ ጋር እናከማቻለን። ባለብዙ ደረጃ ማረጋገጫን ካነቃቁ፣ የተመሰጠረ የማረጋገጫ መተግበሪያ ሚስጥርና በሀሽ የተቀየሩ የመልሶ ማግኛ ኮዶችን እናከማቻለን።',
          },
          {
            label: 'የመመሪያ ማስተላለፊያዎች',
            description: 'ርዕሶች፣ የተቀባይ የኢሜይል አድራሻዎች፣ የመክፈቻ ገደቦች፣ የማብቂያ ቅንብሮች፣ ሁኔታና የክስተት ጊዜዎች፣ የመመሪያ ይዘት እና አባሪዎች።',
          },
          {
            label: 'በጊዜ የታቀዱ ማረጋገጫዎች',
            description:
              'የመደጋገሚያ ድግግሞሽዎ፣ ሰዓትና የሰዓት ሰቅ፣ የተጨማሪ ጊዜና የማስታወሻ ቅንብሮች፣ የእውቂያ የኢሜይል አድራሻዎች፣ ሁኔታ፣ እንዲሁም መርሃ ግብሩ የማስለቀቂያ ሁኔታው ላይ ከደረሰ ሊለቀቁ የሚችሉ መመሪያዎችና አባሪዎች።',
          },
          {
            label: 'የደህንነትና የአገልግሎት መዝገቦች',
            description:
              'በደህንነት ኦዲት መዝገብ ውስጥ የጥያቄ መለያዎች፣ ተገቢ ሲሆን የመለያ መለያዎች፣ እርምጃዎችና መንገዶች፣ የምላሽ ሁኔታ፣ የጊዜ ማህተሞችና የመነሻ IP አድራሻዎች። የማስተላለፊያ ክስተት መዝገቦች የአሳሽ ዝርዝሮችንና በቁልፍ የተሰራ የIP አድራሻ ሀሽን ሊያካትቱ ይችላሉ። የአገልግሎት ኢሜይል መዝገቦች የተቀባይ አድራሻዎችንና የመድረስ ሁኔታን ያካትታሉ።',
          },
        ],
      },
      storage: {
        title: 'ኩኪዎች እና የአሳሽ ማከማቻ',
        paragraphs: [
          'አስፈላጊ ኩኪዎች መግቢያን፣ የመለያ ማገናኘትንና እንደገና ማረጋገጥን ይደግፋሉ።',
          'የአካባቢ ማከማቻ የገጽታና የጎን አሞሌ ምርጫዎችዎን ያስቀምጣል። የክፍለ ጊዜ ማከማቻ የኢሜይል ለውጥን ሲያጠናቅቁ ጊዜያዊ የመግቢያ መረጃን ወይም የኢሜይል አድራሻን ሊይዝ ይችላል።',
        ],
      },
      use: {
        title: 'መረጃን እንዴት እንጠቀማለን',
        body:
          'መረጃዎን መለያዎችን ለማስተዳደርና ለመጠበቅ፣ የፈጠሯቸውን ማስተላለፊያዎችና ማረጋገጫዎች ለማስኬድ፣ የአገልግሎት መልዕክቶችን ለመላክ፣ ለድጋፍ ጥያቄዎች ምላሽ ለመስጠት፣ አላግባብ አጠቃቀምን ለመከላከልና አገልግሎቱን ለማስቀጠል እንጠቀማለን። የግል መረጃን አንሸጥም ወይም ለማስታወቂያ አንጠቀምበትም።',
      },
      protection: {
        title: 'ይዘትን እንዴት እንጠብቃለን',
        introduction:
          'RelayVault የመመሪያ ይዘትንና የአባሪዎችን ይዘት ወደ ዳታቤዝ ከማስቀመጡ በፊት በመተግበሪያው ውስጥ ይመሰጥራል። አገልግሎቱ ይዘቱን ለእርስዎ ለማሳየትና ለመረጧቸው ተቀባዮች ለማድረስ መፍታት ይችላል።',
        noteLabel: 'የምስጠራ ዝርዝር',
        note: 'ይህ በመተግበሪያ ደረጃ የሚደረግ ምስጠራ ነው፤ ከመጨረሻ እስከ መጨረሻ የሚደረግ ምስጠራ አይደለም።',
        details:
          'ርዕሶች፣ የተቀባይና የእውቂያ የኢሜይል አድራሻዎች፣ መርሃ ግብሮች፣ የመዳረሻ ቅንብሮችና የሁኔታ መረጃ የአሠራር መረጃዎች ናቸው፤ ሁሉም እንደ የመመሪያ ይዘት በተመሳሳይ መንገድ አይመሰጠሩም። ለተቀባዮች የሚላኩ ኢሜይሎች የማስተላለፊያውን ርዕስና የመዳረሻ አገናኝ ሊያካትቱ ይችላሉ።',
      },
      google: {
        title: 'በGoogle መግባት',
        introduction:
          'በGoogle ለመግባት ወይም የGoogle መለያን ለማገናኘት ከመረጡ፣ የGoogle መለያ መለያ ቁጥርን፣ የተረጋገጠ የኢሜይል አድራሻንና Google ካቀረበው ስምን እንቀበላለን። Gmail፣ Google Drive፣ እውቂያዎች ወይም የቀን መቁጠሪያ መረጃ ለማግኘት ፈቃድ አንጠይቅም።',
        policyLead: 'የGoogle መለያ መረጃን ለመግቢያ፣ መለያን ለማገናኘትና የመለያ ደህንነትን ለመጠበቅ እንጠቀማለን፤ ይህም በ ',
        policyLink: 'Google API Services User Data Policy',
        policyTail: ' መሠረት ነው።',
      },
      sharing: {
        title: 'መረጃን መቼ እናጋራለን',
        items: [
          {
            label: 'የመረጧቸው ሰዎች',
            description:
              'RelayVault በሰጡን የተቀባይና የማረጋገጫ እውቂያ የኢሜይል አድራሻዎች መልዕክቶችንና አገናኞችን ይልካል። አገናኝ ያገኘ ማንኛውም ሰው የመክፈቻ ገደቡ ወይም የማብቂያ ጊዜው እስኪደርስ፣ ወይም እርስዎ መዳረሻውን እስኪያቋርጡ ድረስ ሊጠቀምበት ይችላል።',
          },
          {
            label: 'የአገልግሎት አቅራቢዎች',
            description:
              'Vercel የፊት ገጹን ያስተናግዳል፤ Railway API ን ያስኬዳል፤ MongoDB Atlas ዳታቤዙን ያቀርባል፤ Upstash በRedis ላይ የተመሠረተ የጥያቄ መገደብና የአሠራር መረጃ ያቀርባል፤ Brevo ለአገልግሎት የሚያስፈልጉ ኢሜይሎችን ይልካል፤ Google ደግሞ የGoogle መግቢያን ያቀርባል። እነዚህ አቅራቢዎች አገልግሎታቸውን ለመስጠት እንደሚያስፈልግ መረጃን ያስኬዳሉ።',
          },
          {
            label: 'ደህንነትና ሕጋዊ ምክንያቶች',
            description:
              'ሕጋዊ የጥያቄ ምላሽ ለመስጠት፣ ተጠቃሚዎችን ወይም አገልግሎቱን ለመጠበቅ፣ አላግባብ አጠቃቀምን ለመመርመር ወይም ውሎቹን ለማስፈጸም በምክንያታዊነት ሲያስፈልግ መረጃ ሊገለጽ ይችላል።',
          },
        ],
        conclusion:
          'የአገልግሎት አቅራቢዎች በአገልግሎት ውሎቻቸውና ተፈጻሚነት ባላቸው የመረጃ ማስተላለፊያ ጥበቃዎች መሠረት ከአገርዎ ውጭ መረጃን ሊያስኬዱ ይችላሉ።',
      },
      retention: {
        title: 'ማቆየት እና መሰረዝ',
        paragraphs: [
          'መለያው ንቁ እስከሆነ ድረስ የመለያ መረጃ ይቆያል። ማስተላለፊያዎችና በጊዜ የታቀዱ ማረጋገጫዎች እስኪሰርዟቸው ድረስ በመለያዎ ውስጥ ይቆያሉ፤ የአገናኞቻቸው መዳረሻ ግን ከዚያ በፊት ሊቋረጥ ወይም ጊዜያቸው ሊያበቃ ይችላል። የማስተላለፊያ አገናኝ የመክፈቻ ገደቡ ሲደርስም መሥራት ያቆማል። የማረጋገጫ ማስለቀቂያ አገናኞች እስከ 72 ሰዓት ድረስ ይሠራሉ፤ ከዚያ በፊትም መዳረሻቸው ሊቋረጥ ይችላል። የአገናኝ ጊዜ ማብቃት ማስተላለፊያውን ወይም የታቀደውን ማረጋገጫ አይሰርዝም። የማስተላለፊያ አባሪዎች ከማስተላለፊያው ጋር ጊዜያቸው ያበቃል። የታቀደ ማረጋገጫ አባሪዎች እስኪያስወግዷቸው ወይም መርሃ ግብሩን እስኪሰርዙ ድረስ ይቆያሉ።',
          'የደህንነት ኦዲት መዝገቦች ከ365 ቀናት በኋላ ጊዜያቸው ያበቃል። የተጠናቀቁ የኢሜይል ማድረስ መዝገቦች ከተጠናቀቁ ከ30 ቀናት በኋላ ጊዜያቸው ያበቃል። የክፍለ ጊዜ መዝገቦችና የአጭር ጊዜ የመግቢያ፣ የማረጋገጫና የይለፍ ቃል መቀየሪያ መዝገቦች በተወሰነላቸው ጊዜ ያበቃሉ። የዳታቤዝ ማጽዳት እነዚህ ጊዜያት ካለፉ በኋላ ሊከናወን ይችላል።',
          'በአገልግሎት አቅራቢዎች ምትኬዎች ውስጥ ያሉ ቅጂዎች በአቅራቢዎቹ የማቆያ መርሃ ግብር መሠረት ሊቆዩ ይችላሉ።',
        ],
      },
      choices: {
        title: 'የእርስዎ ምርጫዎችና ጥያቄዎች',
        paragraphs: [
          'በመተግበሪያው ውስጥ የመለያ ዝርዝሮችን ማዘመን፣ የመገለጫ ፎቶዎን ማስወገድ፣ የአገናኞችን መዳረሻ ማቋረጥ፣ መመሪያዎችን ማጥፋት፣ እና የታቀደ ማረጋገጫን መቀየር ወይም ለጊዜው ማቆም ይችላሉ። መለያ መሰረዝ በራስዎ የሚከናወን አይደለም። መለያዎን ለመዝጋት ወይም የግል መረጃዎን ለማግኘት፣ ለማስተካከል ወይም ለመሰረዝ ከታች ባለው አድራሻ ይጠይቁ። ጥያቄውን ከማስተናገዳችን በፊት ማንነትዎን ልናረጋግጥ እንችላለን።',
          'በGoogle መለያ ቅንብሮች ውስጥ RelayVault የሰጡትን ፈቃድ ማስወገድ ይችላሉ። ይህ የRelayVault መለያዎን አይሰርዝም።',
        ],
      },
      security: {
        title: 'ደህንነት',
        body:
          'የተመሰጠሩ ግንኙነቶችን፣ የይለፍ ቃል ሀሽ ማድረግን፣ የተገደቡ የክፍለ ጊዜ ቆይታዎችንና የደህንነት መዝገብን እንጠቀማለን። ማንኛውም የመስመር ላይ አገልግሎት ሙሉ ደህንነትን ሊያረጋግጥ አይችልም፤ ስለዚህ የመለያ ማረጋገጫ መረጃዎንና የግል አገናኞችዎን በሚስጥር ይጠብቁ።',
      },
      children: {
        title: 'የሕፃናት ግላዊነት',
        body:
          'RelayVault በአካባቢያቸው የመስመር ላይ አገልግሎት ለመጠቀም ከሚያስፈልገው ዝቅተኛ ዕድሜ በታች ለሆኑ ሕፃናት አልተዘጋጀም። ሕፃን የግል መረጃ እንደሰጠ ካሰቡ፣ ከታች ባለው አድራሻ ያግኙን።',
      },
      changes: {
        title: 'ለውጦችና እውቂያ',
        update:
          'RelayVault ወይም የመረጃ አሠራሮቹ ሲቀየሩ ይህን መመሪያ ልናዘምን እንችላለን። የሥራ ላይ የዋለበትን ቀን እናዘምናለን፤ ጉልህ ለውጦች ሲኖሩም አግባብ ሲሆን በአገልግሎቱ ወይም በኢሜይል እናሳውቃለን።',
        contactLead: 'ስለ ግላዊነት ጥያቄዎች ወይም ጥያቄ ለማቅረብ በዚህ ኢሜይል ያግኙን፦ ',
      },
    },
  },
  om: {
    metaTitle: 'Imaammata iccitii | RelayVault',
    metaDescription: 'Odeeffannoo RelayVault walitti qabu, akkamitti itti fayyadamu fi eegu, akkasumas filannoowwan ati qabdu baradhu.',
    title: 'Imaammata iccitii',
    introduction: 'Imaammanni kun akkaataa RelayVault odeeffannoo kee itti fayyadamu fi filannoowwan ati qabdu ibsa.',
    effectiveDate: '24 Muddee 2026',
    layout: {
      effectiveDatePrefix: 'Guyyaa hojii irra oole:',
      onThisPage: 'Fuula kana irratti',
      footerTagline: 'RelayVault · Qajeelfamni of eeggannoodhaan qoodame.',
      footerNavigation: 'Qajeelcha jala fuulaa',
      privacyPolicy: 'Imaammata iccitii',
      termsOfService: 'Ulaagaalee tajaajilaa',
      home: 'Fuula jalqabaa',
    },
    sections: {
      scope: {
        title: 'Waa’ee imaammata kanaa',
        body: 'Imaammanni kun marsariitii RelayVault, herrega, qajeelfamoota dabarsuu fi mirkaneessuu yeroo murtaa’etti qophaa’an ni hammata.',
      },
      information: {
        title: 'Odeeffannoo walitti qabnu',
        items: [
          {
            label: 'Herrega fi seensa',
            description:
              'Teessoo imeelii, maqaa filannoo, haashii jecha iccitii, haala mirkaneessa imeelii, galmeewwan yeroo seensaa fi yeroo herregaa. Suuraa piroofaayilii yoo dabalte, herrega kee wajjin kuusna. Mirkaneessa sadarkaa hedduu yoo dandeessifte, iccitii mirkaneessaa iccitiidhaan kuufame fi koodiiwwan deebisanii argachuuf haashii godhaman kuusna.',
          },
          {
            label: 'Qajeelfamoota dabarsuu',
            description: 'Mata-dureewwan, teessoo imeelii fudhattootaa, daangaa banuu, qindaa’ina dhuma yeroo, haala fi yeroo taateewwanii, qabiyyee qajeelfamootaa fi faayiloota dabalataa.',
          },
          {
            label: 'Mirkaneessuu yeroo murtaa’etti',
            description:
              'Yeroo irra deddeebii, sa’aatii fi naannoo sa’aatii, qindaa’ina yeroo dabalataa fi yaadachiisaa, teessoo imeelii namoota quunnamtii, haala, akkasumas qajeelfamootaa fi faayiloota dabalataa sagantaan sun haala gadhiisuu yoo ga’e gadhiifamuu danda’an.',
          },
          {
            label: 'Galmeewwan nageenyaa fi tajaajilaa',
            description:
              'Galmee odiitii nageenyaa keessatti eenyummaa gaaffii, yeroo barbaachisaa ta’etti eenyummaa herregaa, gochaalee fi daandiiwwan, haala deebii, chaappaa yeroo fi teessoo IP madda. Galmeewwan taateewwan dabarsuu odeeffannoo biraawzarii fi haashii teessoo IP furtuudhaan qophaa’e of keessatti qabachuu danda’u. Galmeewwan imeelii tajaajilaa teessoo fudhattootaa fi haala geessuu ni qabatu.',
          },
        ],
      },
      storage: {
        title: 'Kuukii fi kuusaa biraawzarii',
        paragraphs: [
          'Kuukiiwwan barbaachisoo seensa, walqabsiisa herregaa fi irra deebi’anii mirkaneessuu ni deeggaru.',
          'Kuusaan naannoo filannoo bifa agarsiisaa fi barruu cinaa kee ni kaa’a. Kuusaan yeroo seensaa yeroo jijjiirama imeelii xumurtu odeeffannoo seensa yeroo muraasaa ykn teessoo imeelii qabachuu danda’a.',
        ],
      },
      use: {
        title: 'Odeeffannoo akkamitti fayyadamna',
        body:
          'Odeeffannoo kee herrega bulchuu fi eeguuf, qajeelfamoota dabarsuu fi mirkaneessuu ati uumte hojiirra oolchuuf, ergaa tajaajilaa erguuf, gaaffiiwwan deeggarsaa deebisuuf, itti fayyadama sirrii hin taane ittisuuf, fi tajaajila eegsisuuf fayyadamna. Odeeffannoo dhuunfaa hin gurgurru; beeksisaafis hin fayyadamnu.',
      },
      protection: {
        title: 'Qabiyyee akkamitti eegna',
        introduction:
          'RelayVault qabiyyee qajeelfamootaa fi faayiloota dabalataa kuusdeetaa keessatti kuusuu dura aplikeeshinii keessatti ni iccitiidhaan eegama. Tajaajilichi qabiyyee sana si agarsiisuu fi fudhattoota ati filatteef geessuuf hiikuu danda’a.',
        noteLabel: 'Odeeffannoo iccitii eeguu',
        note: 'Kun iccitiidhaan eegumsa sadarkaa aplikeeshiniiti; iccitiidhaan eegumsa xumura irraa gara xumuraatti miti.',
        details:
          'Mata-dureewwan, teessoo imeelii fudhattootaa fi namoota quunnamtii, sagantaalee, qindaa’ina hayyamaa fi odeeffannoo haalaa odeeffannoo hojii ti; hundi isaanii qabiyyee qajeelfamootaa wajjin haala wal fakkaatuun iccitiidhaan hin eegaman. Imeelonni fudhattootaaf ergaman mata-duree dabarsuu fi hidhaa ittiin argaman qabaachuu danda’u.',
      },
      google: {
        title: 'Google’n seenuu',
        introduction:
          'Google’n seenuu ykn herrega Google walqabsiisuu yoo filatte, eenyummaa herrega Google, teessoo imeelii mirkanaa’e fi Google yoo kenne maqaa ni arganna. Gmail, Google Drive, quunnamtoota ykn daataa kalaandarii argachuuf hayyama hin gaafannu.',
        policyLead: 'Odeeffannoo eenyummaa Google seensa, walqabsiisa herregaa fi nageenya herregaaf fayyadamna; kunis ',
        policyLink: 'Google API Services User Data Policy',
        policyTail: ' wajjin kan walsimu dha.',
      },
      sharing: {
        title: 'Odeeffannoo yoom qoodna',
        items: [
          {
            label: 'Namoota ati filattu',
            description:
              'RelayVault teessoo imeelii fudhattootaa fi namoota quunnamtii mirkaneessaa ati kenniteef ergaa fi hidhaa erga. Namni hidhaa argate kamiyyuu hanga daangaan banuu ykn yeroo dhumaa ga’utti, yookaan hanga ati hayyama itti fayyadama isaa dhaabduutti itti fayyadamuu danda’a.',
          },
          {
            label: 'Dhiyeessitoota tajaajilaa',
            description:
              'Vercel fuula fuulduraa tajaajila; Railway API hojjachiisa; MongoDB Atlas kuusdeetaa kenna; Upstash daangessuu gaaffii Redis irratti hundaa’e fi daataa hojii kenna; Brevo imeelii tajaajilaaf barbaachisu erga; Google immoo seensa Google kenna. Dhiyeessitoonni kun tajaajila isaanii kennuuf akka barbaachisummaa isaatti odeeffannoo ni qindeessu.',
          },
          {
            label: 'Nageenyaa fi sababoota seeraa',
            description:
              'Gaaffii seeraa sirrii deebisuuf, fayyadamtoota ykn tajaajila eeguuf, itti fayyadama sirrii hin taane qorachuuf, ykn ulaagaalee raawwachuuf yoo barbaachise odeeffannoon ni ifa ta’uu danda’a.',
          },
        ],
        conclusion:
          'Dhiyeessitoonni tajaajilaa ulaagaalee tajaajila isaanii fi eegumsa dabarsa daataa hojiirra oolu kamiyyuu jalatti odeeffannoo biyya kee ala qindeessuu danda’u.',
      },
      retention: {
        title: 'Kuusuu fi haquu',
        paragraphs: [
          'Herregni hanga hojii irra jirutti odeeffannoon herregaa ni turu. Qajeelfamoonni dabarsuu fi mirkaneessuu yeroo murtaa’etti qophaa’an hanga ati isaan haqtutti herrega kee keessatti turu; hayyamni itti fayyadama hidhaawwan isaanii garuu dursee haqamuu ykn yeroon isaanii dhumuun danda’a. Hidhaan dabarsuu daangaan banuu isaa yeroo ga’u ni dhaabbata. Hidhaawwan gadhiisa mirkaneessuu hanga sa’aatii 72’f ni hojjatu; kana dura hayyamni itti fayyadama isaanii dhaabbachuu danda’a. Yeroon hidhaa dhumuun qajeelfama dabarsuu ykn mirkaneessuu yeroo murtaa’e hin haqu. Faayiloonni dabarsuu dabarsuun yeroo dhumu waliin ni dhumu. Faayiloonni dabalataa mirkaneessuu yeroo murtaa’e hanga ati isaan haqdu ykn sagantaa sana haqtutti ni turu.',
          'Galmeewwan odiitii nageenyaa guyyoota 365 booda ni dhumu. Galmeewwan geessuu imeelii xumuraman xumuramuu isaanii booda guyyoota 30 keessatti ni dhumu. Galmeewwan seensaa fi galmeewwan yeroo gabaabaa seensaa, mirkaneessaa fi deebisanii kaa’uu yeroo isaanii murtaa’e irratti ni dhumu. Qulqulleessuun kuusdeetaa yeroo dhuma kana booda raawwatamuu danda’a.',
          'Koppiiwwan kuusaa deeggarsaa dhiyeessitoota tajaajilaa keessatti hafan sagantaa kuusaa dhiyeessitootaa jalatti turuu danda’u.',
        ],
      },
      choices: {
        title: 'Filannoowwanii fi gaaffiiwwan kee',
        paragraphs: [
          'Aplikeeshinii keessatti odeeffannoo herregaa haaromsuu, suuraa piroofaayilii haquu, hayyama hidhaawwan irraa kennamu dhaabuu, qajeelfamoota haquu, fi mirkaneessuu yeroo murtaa’e jijjiiruu ykn dhaabuu dandeessa. Herrega haquun ofiin raawwatamuu hin danda’u. Herrega cufuuf ykn odeeffannoo dhuunfaa argachuu, sirreessuu ykn haquu gaafachuuf teessoo armaan gadii fayyadami. Gaaffii kee osoo hin raawwatin eenyummaa kee mirkaneessuu dandeenya.',
          'Qindaa’ina Herrega Google keessatti hayyama RelayVault haquu dandeessa. Kun herrega RelayVault kee hin haqu.',
        ],
      },
      security: {
        title: 'Nageenya',
        body:
          'Walqunnamtii iccitiidhaan eegame, haashii jecha iccitii, yeroo seensaa daangeffame fi galmeessa nageenyaa fayyadamna. Tajaajilli interneetii kamiyyuu nageenya guutuu mirkaneessuu hin danda’u; kanaaf ragaa seensaa herregaa fi hidhaawwan dhuunfaa kee iccitii godhi.',
      },
      children: {
        title: 'Iccitii daa’immanii',
        body:
          'RelayVault daa’imman umuriin isaanii umuriin xiqqaan tajaajila interneetii itti fayyadamuuf barbaachisu gadi jiruuf hin qophoofne. Daa’imni tokko odeeffannoo dhuunfaa kenneera jettee yoo amante, teessoo armaan gadiitiin nu qunnami.',
      },
      changes: {
        title: 'Jijjiirama fi quunnamtii',
        update:
          'RelayVault ykn haalli daataa itti fayyadamnu yeroo jijjiiramu imaammata kana haaromsuu dandeenya. Guyyaa hojii irra oolu ni haaromsina; jijjiirama guddaa yoo jiraate, bakka barbaachisaa ta’etti tajaajila keessaa ykn imeeliidhaan si beeksifna.',
        contactLead: 'Gaaffiiwwan iccitii ykn gaafii dhiyeessuuf imeeliidhaan nu qunnami: ',
      },
    },
  },
  ti: {
    metaTitle: 'ናይ ብሕትውና መምርሒ | RelayVault',
    metaDescription: 'RelayVault እንታይ ሓበሬታ ከም ዝእክብ፣ ብኸመይ ከም ዝጥቀመሉን ዝሕልዎን፣ ከምኡውን እንታይ ምርጫታት ከም ዘለዉኻ ፍለጥ።',
    title: 'ናይ ብሕትውና መምርሒ',
    introduction: 'እዚ መምርሒ ከመይ ጌሩ RelayVault ሓበሬታኻ ከም ዝጥቀመሉን ዘለዉኻ ምርጫታትን ይገልጽ።',
    effectiveDate: '24 ዲሰምበር 2026',
    layout: {
      effectiveDatePrefix: 'ዝጸንዓሉ ዕለት፦',
      onThisPage: 'ኣብዚ ገጽ',
      footerTagline: 'RelayVault · መምርሒታት ብጥንቃቐ ይካፈሉ።',
      footerNavigation: 'ናይ ታሕተዋይ ገጽ ምምራሕ',
      privacyPolicy: 'ናይ ብሕትውና መምርሒ',
      termsOfService: 'ውዕላት ኣገልግሎት',
      home: 'መበገሲ ገጽ',
    },
    sections: {
      scope: {
        title: 'ብዛዕባ እዚ መምርሒ',
        body: 'እዚ መምርሒ ንመርበብ ሓበሬታ RelayVault፣ ኣካውንታት፣ ምስግጋር መምርሒታትን ብመደብ ዝግበሩ ምርግጋጻትን ይሽፍን።',
      },
      information: {
        title: 'እንእክቦ ሓበሬታ',
        items: [
          {
            label: 'ኣካውንትን ምእታውን',
            description:
              'ኣድራሻ ኢመይል፣ ኣማራጺ ስም፣ ሓሽ ቃል ምስጢር፣ ኩነታት ምርግጋጽ ኢመይል፣ መዝገባት ክፍለ ጊዜን ግዜያዊ ምልክታት ኣካውንትን። ስእሊ ፕሮፋይል እንተ ወሲኽካ፣ ምስ ኣካውንትካ ንዕቅቦ። ብዙሕ ደረጃ ምርግጋጽ እንተ ኣኽኢልካ፣ ብኢንክሪፕሽን ዝተሓለወ ምስጢር ኣረጋጋጺን ብሓሽ ዝተቐየሩ ኮዳት መልሶ ምርካብን ንዕቅብ።',
          },
          {
            label: 'ምስግጋር መምርሒታት',
            description: 'ኣርእስታት፣ ኣድራሻ ኢመይል ተቐበልቲ፣ ደረት ምኽፋት፣ ቅንብራት ምውዳእ፣ ኩነታትን ግዜ ፍጻመታትን፣ ትሕዝቶ መምርሒን መልጎማትን።',
          },
          {
            label: 'ብመደብ ዝግበሩ ምርግጋጻት',
            description:
              'ድግግሞሽ፣ ሰዓትን ናይ ሰዓት ዞባን፣ ቅንብራት ጸጋ ግዜን መዘኻኸሪን፣ ኣድራሻታት ኢመይል ርክባት፣ ኩነታት፣ ከምኡውን መደብ ናብ ኩነታት ምልቃቕ እንተ በጺሑ ክልቀቑ ዝኽእሉ መምርሒታትን መልጎማትን።',
          },
          {
            label: 'መዝገባት ድሕነትን ኣገልግሎትን',
            description:
              'ኣብ መዝገብ ኦዲት ድሕነት መለለዪታት ሕቶ፣ ኣብ ዘድሊ እዋን መለለዪታት ኣካውንት፣ ተግባራትን መስመራትን፣ ኩነታት ምላሽ፣ ምልክታት ግዜን ናይ መበገሲ IP ኣድራሻታትን። መዝገባት ፍጻመ ምስግጋር ዝርዝር መርበብ ሓበሬታን ብመፍትሕ ዝተሰርሐ ሓሽ ናይ IP ኣድራሻን ክሓዙ ይኽእሉ። መዝገባት ኢመይል ኣገልግሎት ኣድራሻታት ተቐበልቲን ኩነታት ምብጻሕን ይሓዙ።',
          },
        ],
      },
      storage: {
        title: 'ኩኪታትን መኽዘን መርበብ ሓበሬታን',
        paragraphs: [
          'ኣገደስቲ ኩኪታት ምእታው፣ ምትእስሳር ኣካውንትን ዳግማይ ምርግጋጽን ይሕግዙ።',
          'ናይ ከባቢ መኽዘን ምርጫታት ገጽታኻን ጎድናዊ መስመርን ይዕቅብ። መኽዘን ክፍለ ጊዜ ኢመይል ክትቅይር ከለኻ ግዝያዊ ሓበሬታ ምእታው ወይ ኣድራሻ ኢመይል ክሕዝ ይኽእል።',
        ],
      },
      use: {
        title: 'ሓበሬታ ብኸመይ ንጥቀመሉ',
        body:
          'ሓበሬታኻ ኣካውንታት ንምምሕዳርን ንምሕላውን፣ እቶም ዝፈጠርካዮም ምስግጋራትን ምርግጋጻትን ንምስራሕ፣ መልእኽታት ኣገልግሎት ንምልኣኽ፣ ንሕቶታት ደገፍ ንምምላስ፣ ዘይግቡእ ኣጠቓቕማ ንምክልኻልን ኣገልግሎት ንምቕጻልን ንጥቀመሉ። ውልቃዊ ሓበሬታ ኣይንሸይጥን ኢና፣ ንምውሳኽ መወዓውዒ እውን ኣይንጥቀመሉን።',
      },
      protection: {
        title: 'ትሕዝቶ ብኸመይ ንሕሉ',
        introduction:
          'RelayVault ትሕዝቶ መምርሒታትን ትሕዝቶ መልጎማትን ናብ ዳታቤዝ ቅድሚ ምዕቃቡ ኣብ ውሽጢ መተግበሪ ብኢንክሪፕሽን ይሕልዎ። እቲ ኣገልግሎት ነቲ ትሕዝቶ ንኽትርእዮን ንዝመረጽካዮም ተቐበልቲ ንኽበጽሕን ክፈትሖ ይኽእል።',
        noteLabel: 'ዝርዝር ኢንክሪፕሽን',
        note: 'እዚ ናይ መተግበሪ ደረጃ ኢንክሪፕሽን እዩ፤ ካብ መወዳእታ ክሳብ መወዳእታ ዝግበር ኢንክሪፕሽን ኣይኮነን።',
        details:
          'ኣርእስታት፣ ኣድራሻታት ኢመይል ተቐበልትን ርክባትን፣ መደባት፣ ቅንብራት መእተዊን ሓበሬታ ኩነታትን ናይ ስራሕ ሓበሬታ እዩ፤ ኩሉ ከም ትሕዝቶ መምርሒ ብሓደ መንገዲ ኣይኢንክሪፕትን። ናብ ተቐበልቲ ዝለኣኽ ኢመይል ኣርእስቲ ምስግጋርን መእተዊ ሊንክን ክሓዝ ይኽእል።',
      },
      google: {
        title: 'ብGoogle ምእታው',
        introduction:
          'ብGoogle ክትኣቱ ወይ ኣካውንት Google ከተተሓሕዝ እንተ መሪጽካ፣ መለለዪ ኣካውንት Google፣ ዝተረጋገጸ ኣድራሻ ኢመይልን Google እንተ ሂቡ ስምን ንቕበል። Gmail፣ Google Drive፣ ርክባት ወይ ዳታ ካሌንደር ንምርካብ ፍቓድ ኣይንሓትትን።',
        policyLead: 'ሓበሬታ መንነት Google ንምእታው፣ ኣካውንት ንምትእስሳርን ድሕነት ኣካውንት ንምሕላውን ንጥቀመሉ፤ እዚ ድማ ብመሰረት ',
        policyLink: 'Google API Services User Data Policy',
        policyTail: ' እዩ።',
      },
      sharing: {
        title: 'ሓበሬታ መዓስ ንካፈል',
        items: [
          {
            label: 'እቶም ዝመረጽካዮም ሰባት',
            description:
              'RelayVault መልእኽታትን ሊንክታትን ናብቶም ዝሃብካና ኣድራሻታት ኢመይል ተቐበልትን ርክባት ምርግጋጽን ይልእኽ። ሊንክ ዝረኸበ ዝኾነ ሰብ ክሳብ ደረት ምኽፋት ወይ ግዜ ምውዳእ ዝበጽሕ፣ ወይ ንስኻ መእተዊኡ ክሳብ እትቋርጽ ክጥቀመሉ ይኽእል።',
          },
          {
            label: 'ኣቕረብቲ ኣገልግሎት',
            description:
              'Vercel ንፊት ገጽ የተኣናግድ፤ Railway ንAPI የስርሕ፤ MongoDB Atlas ንዳታቤዝ ይህብ፤ Upstash ኣብ Redis ዝተመርኮሰ ምግዳብ ሕቶታትን ናይ ስራሕ ዳታን ይህብ፤ Brevo ንኣገልግሎት ዘድሊ ኢመይላት ይልእኽ፤ Google ድማ ምእታው Google ይህብ። እዞም ኣቕረብቲ ኣገልግሎቶም ንምቕራብ ከም ዘድሊ ሓበሬታ የስርሑ።',
          },
          {
            label: 'ምኽንያታት ድሕነትን ሕግን',
            description:
              'ንቅኑዕ ሕጋዊ ሕቶ ንምምላስ፣ ተጠቀምቲ ወይ ኣገልግሎት ንምሕላው፣ ዘይግቡእ ኣጠቓቕማ ንምምርማር ወይ ውዕላት ንምፍጻም ብምኽንያት እንተ ኣድልዩ ሓበሬታ ክግለጽ ይኽእል።',
          },
        ],
        conclusion:
          'ኣቕረብቲ ኣገልግሎት ብመሰረት ውዕላት ኣገልግሎቶምን ተግባራዊ መከላኸሊታት ምስግጋር ዳታን ካብ ሃገርካ ወጻኢ ሓበሬታ ከስርሑ ይኽእሉ።',
      },
      retention: {
        title: 'ምዕቃብን ምስራዝን',
        paragraphs: [
          'ኣካውንት ንጡፍ ክሳብ ዝኾነ ሓበሬታ ኣካውንት ይጸንሕ። ምስግጋራትን ብመደብ ዝግበሩ ምርግጋጻትን ክሳብ እትስርዞም ኣብ ኣካውንትካ ይጸንሑ፤ መእተዊ ሊንክታቶም ግን ቀዲሙ ክቋረጽ ወይ ግዜኡ ክውዳእ ይኽእል። ሊንክ ምስግጋር ደረት ምኽፋት ምስ በጽሐ እውን ስራሕ የቋርጽ። ሊንክ ምልቃቕ ምርግጋጽ ክሳብ 72 ሰዓት ይሰርሕ፣ ቅድሚኡ ድማ መእተዊኡ ክቋረጽ ይኽእል። ሊንክ ምውዳእ ነቲ ምስግጋር ወይ ብመደብ ዝግበር ምርግጋጽ ኣይስርዞን። መልጎማት ምስግጋር ምስቲ ምስግጋር ግዜአን ይውዳእ። መልጎማት ምርግጋጽ ክሳብ እትኣልዮም ወይ ነቲ መደብ እትስርዞ ይጸንሑ።',
          'መዝገባት ኦዲት ድሕነት ድሕሪ 365 መዓልታት ግዜኦም ይውዳእ። ዝተዛዘሙ መዝገባት ምብጻሕ ኢመይል ድሕሪ ምዝዛሞም 30 መዓልታት ይውዳእ። ክፍለ ጊዜታትን ናይ ሓጺር ግዜ ምእታው፣ ምርግጋጽን ምሕዳስን መዝገባት ኣብ ዝተመደበ ግዜኦም ይውዳእ። ምጽራይ ዳታቤዝ ድሕሪ እዚ ግዜታት ክካየድ ይኽእል።',
          'ኣብ መተሓላለፊ ኣቕረብቲ ኣገልግሎት ዘለዉ ቅዳሓት ብመሰረት መደብ ምዕቃብ እቶም ኣቕረብቲ ክጸንሑ ይኽእሉ።',
        ],
      },
      choices: {
        title: 'ምርጫታትካን ሕቶታትካን',
        paragraphs: [
          'ኣብቲ መተግበሪ ዝርዝራት ኣካውንት ከተሐድስ፣ ስእሊ ፕሮፋይልካ ከተልግስ፣ መእተዊ ሊንክታት ከተቋርጽ፣ መምርሒታት ክትስርዝ፣ ከምኡውን ብመደብ ዝግበር ምርግጋጽ ክትቅይር ወይ ከተደርግሖ ትኽእል። ምስራዝ ኣካውንት ባዕልኻ ክትገብሮ ኣይትኽእልን። ኣካውንትካ ንምዕጻው ወይ ውልቃዊ ሓበሬታ ንምርካብ፣ ንምእራም ወይ ንምስራዝ ኣብ ታሕቲ ዘሎ ኣድራሻ ሕተት። ቅድሚ ሕቶኻ ምስራሕና መንነትካ ከነረጋግጽ ንኽእል።',
          'ኣብ ቅንብራት ኣካውንት Google ፍቓድ መእተዊ RelayVault ከተልግስ ትኽእል። እዚ ንኣካውንት RelayVault ኣይስርዞን።',
        ],
      },
      security: {
        title: 'ድሕነት',
        body:
          'ኢንክሪፕት ዝተገብረሉ ርክብ፣ ሓሽ ቃል ምስጢር፣ ዝተገደበ ናይ ክፍለ ጊዜ ንውሓትን መዝገብ ድሕነትን ንጥቀም። ዝኾነ ኣገልግሎት ኦንላይን ምሉእ ድሕነት ከረጋግጽ ኣይክእልን፤ ስለዚ መርትዖታት ኣካውንትካን ሕቡእ ሊንክታትካን ብምስጢር ሓሉ።',
      },
      children: {
        title: 'ብሕትውና ቆልዑ',
        body:
          'RelayVault ኣብ ቦታኦም ኣገልግሎት ኦንላይን ንምጥቃም ካብ ዘድሊ ዝተሓተ ዕድመ ንታሕቲ ንዘለዉ ቆልዑ ኣይተዳለወን። ሓደ ቆልዓ ውልቃዊ ሓበሬታ ከም ዝሃበ እንተ ኣሚንካ፣ በቲ ኣብ ታሕቲ ዘሎ ኣድራሻ ርኸበና።',
      },
      changes: {
        title: 'ለውጥታትን ርክብን',
        update:
          'RelayVault ወይ ኣገባብ ምስራሕ ዳታና እንተ ተቐይሩ ነዚ መምርሒ ከነሐድሶ ንኽእል። ዕለት ተፈጻሚነት ከነሐድስ ኢና፤ ኣገደስቲ ለውጥታት እንተ ኣለዉ ድማ ኣብ ኣገልግሎት ወይ ብኢመይል ኣብ ዝምጥን እዋን ከነፍልጠካ ኢና።',
        contactLead: 'ሕቶታት ብሕትውና ወይ ሕቶ ንምቕራብ ብኢመይል ርኸበና፦ ',
      },
    },
  },
};
