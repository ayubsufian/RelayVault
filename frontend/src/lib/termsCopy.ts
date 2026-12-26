import type { LanguageCode } from './i18n';

export type TermsCopy = {
  metaTitle: string;
  metaDescription: string;
  title: string;
  introduction: string;
  effectiveDate: string;
  sections: {
    service: { title: string; paragraphs: readonly string[] };
    account: { title: string; body: string };
    instructions: {
      title: string;
      ownership: string;
      privacyLead: string;
      privacyLink: string;
      privacyTail: string;
      access: string;
      deletion: string;
    };
    acceptableUse: { title: string; paragraphs: readonly string[] };
    availability: { title: string; body: string };
    ownership: { title: string; paragraphs: readonly string[] };
    liability: { title: string; paragraphs: readonly string[] };
    ending: { title: string; contactLead: string };
  };
};

export const termsCopy: Record<LanguageCode, TermsCopy> = {
  en: {
    metaTitle: 'Terms of service | RelayVault',
    metaDescription: 'Terms for using RelayVault to prepare and share instructions and scheduled check-ins.',
    title: 'Terms of service',
    introduction: 'These terms explain the rules for using RelayVault. By creating an account or using the service, you agree to them.',
    effectiveDate: '24 December 2026',
    sections: {
      service: {
        title: 'The service',
        paragraphs: [
          'RelayVault lets you prepare instructions and share them with chosen recipients through email links. You can also set recurring check-ins. If you miss one, RelayVault can send reminders during its grace period and alert confirmed contacts with time-limited access if the period ends before you check in.',
          'RelayVault is for communication and planning. It does not monitor safety or provide emergency or medical response. A missed check-in does not show that someone is in danger. For urgent help, contact emergency services or someone directly.',
        ],
      },
      account: {
        title: 'Account and security',
        body:
          'You must be legally able to agree to these terms where you live. Use an email address you control, keep your password and multi-factor recovery codes private, and keep your account details current. You are responsible for activity through your account; tell us promptly if you suspect unauthorized access.',
      },
      instructions: {
        title: 'Instructions and links',
        ownership: 'You keep ownership of the content you provide. You are responsible for its accuracy and legality, and for having permission to share it. Check recipient addresses before sending.',
        privacyLead:
          'You allow RelayVault to host, encrypt, process, display, and transmit your content as needed to provide the features you choose, protect the service, and send related service messages. Our ',
        privacyLink: 'Privacy policy',
        privacyTail: ' explains how we handle personal information.',
        access:
          'Anyone with an access link may be able to view its content until the link expires, reaches its opening limit, or is revoked. Revoking a link stops future access through it, but cannot undo information already viewed or copied.',
        deletion:
          'You can revoke or delete a handoff, or pause or delete a scheduled check-in and remove its contacts. Deleting a handoff or schedule disables its links and removes its instructions and attachments from active service records. We cannot recall emails already sent.',
      },
      acceptableUse: {
        title: 'Acceptable use',
        paragraphs: [
          'Do not use RelayVault to violate the law or another person’s rights, threaten or harm anyone, send unwanted messages, distribute malicious content, disrupt the service, or bypass its security controls.',
          'We may restrict or suspend access to address abuse, security risks, legal requirements, or a material breach of these terms. When practical, we will explain the reason and give you a chance to resolve the issue.',
        ],
      },
      availability: {
        title: 'Availability and providers',
        body:
          'RelayVault depends on third-party services for hosting, storage, email, and optional Google sign-in. Network or provider issues may delay or interrupt features, email, or scheduled actions. Those providers’ terms and privacy practices also apply to their services.',
      },
      ownership: {
        title: 'Ownership and changes',
        paragraphs: [
          'RelayVault’s name, branding, software, and design belong to the service operator or its licensors. These terms do not give you ownership of them.',
          'We may change features and update these terms as the service changes. We will post an updated effective date and notify you of material changes through the service or by email. Where applicable law requires your acceptance, we will ask for it before updated terms apply. If you do not agree to a change, stop using RelayVault.',
        ],
      },
      liability: {
        title: 'Disclaimers and liability',
        paragraphs: [
          'RelayVault is provided on an “as available” basis. We do not guarantee uninterrupted operation, successful email delivery, or that a recipient will open or act on an instruction. To the extent permitted by applicable law, we disclaim warranties not expressly stated in these terms.',
          'To the extent permitted by applicable law, RelayVault is not responsible for indirect, incidental, special, or consequential loss. Nothing in these terms limits responsibility that applicable law does not allow us to exclude.',
        ],
      },
      ending: {
        title: 'Ending use and contact',
        contactLead: 'You can stop using RelayVault at any time. Account closure is not self-service; to request closure or ask about these terms, email ',
      },
    },
  },
  am: {
    metaTitle: 'የአገልግሎት ውሎች | RelayVault',
    metaDescription: 'መመሪያዎችንና በጊዜ የታቀዱ ማረጋገጫዎችን ለማዘጋጀትና ለማጋራት RelayVault ን ለመጠቀም የሚመለከቱ ውሎች።',
    title: 'የአገልግሎት ውሎች',
    introduction: 'እነዚህ ውሎች RelayVault ን ለመጠቀም የሚተገበሩትን ሕጎች ያብራራሉ። መለያ በመፍጠር ወይም አገልግሎቱን በመጠቀም እነዚህን ውሎች ይቀበላሉ።',
    effectiveDate: '24 ዲሴምበር 2026',
    sections: {
      service: {
        title: 'አገልግሎቱ',
        paragraphs: [
          'RelayVault መመሪያዎችን እንዲያዘጋጁና በኢሜይል አገናኞች ለመረጧቸው ተቀባዮች እንዲያጋሩ ያስችልዎታል። ተደጋጋሚ ማረጋገጫዎችንም ማቀድ ይችላሉ። አንዱን ካመለጡ፣ RelayVault በተጨማሪ ጊዜው ውስጥ ማስታወሻዎችን ሊልክና ያ ጊዜ ከማለቁ በፊት ካልገቡ ለተረጋገጡ እውቂያዎች ጊዜው የተገደበ መዳረሻ ሊሰጥ ይችላል።',
          'RelayVault ለግንኙነትና ለዕቅድ የሚያገለግል ነው። ደህንነትን አይከታተልም፣ የአደጋ ጊዜ ወይም የሕክምና ምላሽም አይሰጥም። ያመለጠ ማረጋገጫ አንድ ሰው አደጋ ላይ መሆኑን አያሳይም። አስቸኳይ እርዳታ ከፈለጉ የአደጋ ጊዜ አገልግሎትን ወይም አንድን ሰው በቀጥታ ያግኙ።',
        ],
      },
      account: {
        title: 'መለያ እና ደህንነት',
        body:
          'በሚኖሩበት ቦታ እነዚህን ውሎች በሕግ ለመቀበል ብቁ መሆን አለብዎት። እርስዎ የሚቆጣጠሩትን የኢሜይል አድራሻ ይጠቀሙ፣ የይለፍ ቃልዎንና ባለብዙ ደረጃ ማረጋገጫ የመልሶ ማግኛ ኮዶችን በሚስጥር ይጠብቁ፣ እንዲሁም የመለያ ዝርዝሮችዎን ወቅታዊ ያድርጉ። በመለያዎ የሚከናወኑ እንቅስቃሴዎች ኃላፊነት የእርስዎ ነው፤ ያልተፈቀደ መዳረሻ እንዳለ ከጠረጠሩ በፍጥነት ያሳውቁን።',
      },
      instructions: {
        title: 'መመሪያዎች እና አገናኞች',
        ownership:
          'የሚያቀርቡት ይዘት ባለቤትነት የእርስዎ ነው። የይዘቱ ትክክለኛነትና ሕጋዊነት፣ እንዲሁም ለማጋራት ፈቃድ መኖሩ ኃላፊነት የእርስዎ ነው። ከመላክዎ በፊት የተቀባይ አድራሻዎችን ያረጋግጡ።',
        privacyLead:
          'የመረጧቸውን ባህሪያት ለማቅረብ፣ አገልግሎቱን ለመጠበቅና ተያያዥ የአገልግሎት መልዕክቶችን ለመላክ እንደሚያስፈልገው ይዘትዎን እንድናስተናግድ፣ እንድንመሰጥር፣ እንድናስኬድ፣ እንድናሳይና እንድናስተላልፍ RelayVault ን ይፈቅዱለታል። የእኛ ',
        privacyLink: 'የግላዊነት መመሪያ',
        privacyTail: ' የግል መረጃን እንዴት እንደምንይዝ ያብራራል።',
        access:
          'የመዳረሻ አገናኝ ያለው ማንኛውም ሰው አገናኙ እስኪያበቃ፣ የመክፈቻ ገደቡ እስኪደርስ ወይም መዳረሻው እስኪቋረጥ ድረስ ይዘቱን ማየት ይችላል። የአገናኙን መዳረሻ ማቋረጥ በእሱ በኩል የወደፊት መዳረሻን ያቆማል፤ አስቀድሞ የታየ ወይም የተቀዳ መረጃን ግን መመለስ አይችልም።',
        deletion:
          'ማስተላለፊያን ማስቆም ወይም መሰረዝ፣ የታቀደ ማረጋገጫን ለጊዜው ማቆም ወይም መሰረዝ፣ እንዲሁም እውቂያዎቹን ማስወገድ ይችላሉ። ማስተላለፊያን ወይም መርሃ ግብርን መሰረዝ አገናኞቹን ያሰናክላል፣ መመሪያዎቹንና አባሪዎቹንም ከንቁ የአገልግሎት መዝገቦች ያስወግዳል። አስቀድመው የተላኩ ኢሜይሎችን መመለስ አንችልም።',
      },
      acceptableUse: {
        title: 'ተቀባይነት ያለው አጠቃቀም',
        paragraphs: [
          'RelayVault ን ሕግን ወይም የሌላ ሰውን መብት ለመጣስ፣ ማንንም ለማስፈራራት ወይም ለመጉዳት፣ ያልተፈለጉ መልዕክቶችን ለመላክ፣ ጎጂ ይዘትን ለማሰራጨት፣ አገልግሎቱን ለማወክ ወይም የደህንነት መቆጣጠሪያዎቹን ለማለፍ አይጠቀሙ።',
          'አላግባብ አጠቃቀምን፣ የደህንነት አደጋዎችን፣ ሕጋዊ ግዴታዎችን ወይም የእነዚህን ውሎች ጉልህ ጥሰት ለመፍታት መዳረሻን ልንገድብ ወይም ልናግድ እንችላለን። በተቻለ ጊዜ ምክንያቱን እናብራራለን፣ ችግሩን እንዲፈቱም ዕድል እንሰጣለን።',
        ],
      },
      availability: {
        title: 'መገኘት እና አቅራቢዎች',
        body:
          'RelayVault ለማስተናገድ፣ ለማከማቻ፣ ለኢሜይልና አማራጭ ለሆነው የGoogle መግቢያ በሶስተኛ ወገን አገልግሎቶች ላይ ይመረኮዛል። የኔትወርክ ወይም የአቅራቢ ችግሮች ባህሪያትን፣ ኢሜይልን ወይም በጊዜ የታቀዱ እርምጃዎችን ሊያዘገዩ ወይም ሊያቋርጡ ይችላሉ። የእነዚያ አቅራቢዎች ውሎችና የግላዊነት አሠራሮችም በአገልግሎቶቻቸው ላይ ይተገበራሉ።',
      },
      ownership: {
        title: 'ባለቤትነት እና ለውጦች',
        paragraphs: [
          'የRelayVault ስም፣ የምርት መለያ፣ ሶፍትዌርና ዲዛይን የአገልግሎቱ ኦፕሬተር ወይም ፈቃድ ሰጪዎቹ ንብረት ናቸው። እነዚህ ውሎች የእነሱን ባለቤትነት አይሰጡዎትም።',
          'አገልግሎቱ ሲቀየር ባህሪያትን ልንቀይርና እነዚህን ውሎች ልናዘምን እንችላለን። የተዘመነውን የሥራ ላይ የዋለበት ቀን እናትማለን፣ ጉልህ ለውጦችንም በአገልግሎቱ ወይም በኢሜይል እናሳውቅዎታለን። ተፈጻሚ ሕግ ፈቃድዎን ከጠየቀ፣ የተዘመኑት ውሎች ከመተግበራቸው በፊት እንጠይቃለን። ለውጡን ካልተስማሙ RelayVault መጠቀምዎን ያቁሙ።',
        ],
      },
      liability: {
        title: 'የኃላፊነት ማስተባበያ እና ገደብ',
        paragraphs: [
          'RelayVault እንደሚገኝበት ሁኔታ ይቀርባል። ያልተቋረጠ ሥራን፣ ኢሜይል በተሳካ ሁኔታ መድረሱን ወይም ተቀባይ መመሪያን እንደሚከፍት ወይም እርምጃ እንደሚወስድ አናረጋግጥም። ተፈጻሚ ሕግ በሚፈቅደው መጠን፣ በእነዚህ ውሎች በግልጽ ያልተገለጹ ዋስትናዎችን እናስተባብላለን።',
          'ተፈጻሚ ሕግ በሚፈቅደው መጠን፣ RelayVault በተዘዋዋሪ፣ በአጋጣሚ፣ በልዩ ሁኔታ ወይም በውጤት ምክንያት ለሚደርስ ኪሳራ ኃላፊ አይሆንም። እነዚህ ውሎች ተፈጻሚ ሕግ እንዳንገድበው የማይፈቅደውን ኃላፊነት አይገድቡም።',
        ],
      },
      ending: {
        title: 'አጠቃቀምን ማቆም እና እውቂያ',
        contactLead: 'RelayVault መጠቀምዎን በማንኛውም ጊዜ ማቆም ይችላሉ። መለያ መዝጋት በራስዎ አይከናወንም፤ መዝጋት ለመጠየቅ ወይም ስለእነዚህ ውሎች ለመጠየቅ በኢሜይል ያግኙን፦ ',
      },
    },
  },
  om: {
    metaTitle: 'Ulaagaalee tajaajilaa | RelayVault',
    metaDescription: 'RelayVault qajeelfamoota qopheessuu, qooduu fi yeroo murtaa’etti mirkaneessuu irratti fayyadamuuf ulaagaalee.',
    title: 'Ulaagaalee tajaajilaa',
    introduction: 'Ulaagaaleen kun seera RelayVault itti fayyadamuuf ta’u ibsu. Herrega yoo uumte ykn tajaajila yoo fayyadamte, ulaagaalee kana ni fudhatta.',
    effectiveDate: '24 Muddee 2026',
    sections: {
      service: {
        title: 'Tajaajila',
        paragraphs: [
          'RelayVault qajeelfamoota qopheessitee hidhaa imeeliitiin fudhattoota filatte waliin akka qooddu si dandeessisa. Mirkaneessuu yeroo irra deddeebi’amuus qindeessuu dandeessa. Yoo tokko dhiiste, RelayVault yeroo eeggannoo keessatti yaadachiisa erguu danda’a; yeroo sun osoo hin xumuramin yoo hin mirkaneessin, namoota quunnamtii mirkanaa’aniif yeroo daangeffameef qajeelfama argamsiisuu danda’a.',
          'RelayVault qunnamtii fi karooraaf tajaajila. Nageenya namaa hin to’atu, deebii balaa tasaa ykn yaalaa hin kennu. Mirkaneessuu dhiisuun namni tokko balaaf saaxilame jechuu miti. Gargaarsa ariifachiisaa yoo barbaadde, tajaajila balaa tasaa ykn nama tokko kallattiin qunnami.',
        ],
      },
      account: {
        title: 'Herregaa fi nageenya',
        body:
          'Bakka jiraattu keessatti ulaagaalee kana seeraan fudhachuu danda’uu qabda. Teessoo imeelii ati to’attu fayyadami, jecha iccitii fi koodiiwwan deebisanii argachuu mirkaneessa sadarkaa hedduu iccitii godhi, odeeffannoo herregaa kees haaromsi. Sochii herrega keetiin raawwatamuuf ati itti gaafatamta; seensa hayyama hin qabne yoo shakkite daftee nu beeksisi.',
      },
      instructions: {
        title: 'Qajeelfamootaa fi hidhaawwan',
        ownership:
          'Qabiyyee ati kennitu irratti abbummaan kan kee ti. Sirrummaa fi seera qabeessummaa qabiyyee sanaa, akkasumas qooduuf hayyama qabaachuu keetti ati itti gaafatamta. Osoo hin ergatin teessoo fudhattootaa mirkaneessi.',
        privacyLead:
          'Amaloota ati filatte kennuuf, tajaajila eeguuf, fi ergaa tajaajilaa walqabatu erguuf akka barbaachisummaa isaatti qabiyyee kee akka keessummeessinu, iccitiidhaan eegnu, qindeessinu, agarsiisnu fi dabarsinu RelayVault ni hayyamta. ',
        privacyLink: 'Imaammanni iccitii keenya',
        privacyTail: ' odeeffannoo dhuunfaa akkamitti akka qabnu ibsa.',
        access:
          'Namni hidhaa ittiin seenu qabu kamiyyuu hanga hidhaan sun dhumuu, daangaan banuu ga’uu ykn hayyamni isaa dhaabbatutti qabiyyee isaa ilaaluu danda’a. Hayyama hidhaa dhaabuun ittiin seenuu fuulduraa ni uggura; odeeffannoo duraan ilaalame ykn garagalfame garuu duubatti deebisuu hin danda’u.',
        deletion:
          'Dabarsa qajeelfamaa dhaabuu ykn haquu dandeessa; mirkaneessuu yeroo murtaa’e dhaabuu ykn haquu, akkasumas namoota quunnamtii keessaa baasuu dandeessa. Dabarsa ykn sagantaa haquun hidhaawwan isaa hojii irraa oolcha, qajeelfamootaa fi faayiloota dabalataas galmee tajaajila hojii irra jiruu keessaa haqa. Imeelii duraan ergamte deebisuu hin dandeenyu.',
      },
      acceptableUse: {
        title: 'Itti fayyadama fudhatama qabu',
        paragraphs: [
          'RelayVault seera ykn mirga nama biraa cabsuuf, nama sodaachisuu ykn miidhuuf, ergaa hin barbaadamne erguuf, qabiyyee miidhaa qabu tamsaasuuf, tajaajila jeequuf ykn to’annoo nageenyaa irra darbuuf hin fayyadamin.',
          'Itti fayyadama sirrii hin taane, balaa nageenyaa, dirqama seeraa ykn ulaagaalee kana cabsuu guddaa furuuf seensa daangessuu ykn dhaabuu dandeenya. Yeroo danda’ametti sababaa isaa ibsina, rakkoo sana furuufis carraa siif kennina.',
        ],
      },
      availability: {
        title: 'Argamuu fi dhiyeessitoota',
        body:
          'RelayVault keessummeessuu, kuusuu, imeelii fi seensa Google filannoo ta’eef tajaajiloota qaama sadaffaa irratti hirkata. Rakkoon neetworkii ykn dhiyeessaa amaloota, imeelii ykn hojiiwwan yeroo murtaa’an turuu ykn addaan kutuu danda’a. Ulaagaaleen fi imaammanni iccitii dhiyeessitoota sanaas tajaajiloota isaanii irratti ni raawwatama.',
      },
      ownership: {
        title: 'Abbummaa fi jijjiirama',
        paragraphs: [
          'Maqaan RelayVault, mallattoon daldalaa, sooftiweerii fi dizaayiniin kan hojjechiisaa tajaajilaa ykn hayyama kennitoota isaa ti. Ulaagaaleen kun abbummaa isaanii siif hin kennan.',
          'Tajaajilli yeroo jijjiiramu amaloota jijjiiruu fi ulaagaalee kana haaromsuu dandeenya. Guyyaa hojii irra oolu haarome ni maxxansina, jijjiirama guddaa tajaajila keessatti ykn imeeliidhaan si beeksifna. Seerri hojiirra jiru fudhatama kee yoo barbaade, ulaagaaleen haaroman hojiirra ooluu isaanii dura ni gaafanna. Jijjiirama tokko yoo hin fudhanne, RelayVault fayyadamuu dhaabi.',
        ],
      },
      liability: {
        title: 'Haquu itti gaafatamummaa fi daangaa isaa',
        paragraphs: [
          'RelayVault akka haala jiruutiin dhiyaata. Hojii addaan hin cinne, imeeliin milkaa’inaan geessuu ykn fudhataan qajeelfama banuu ykn irratti tarkaanfii fudhachuu isaa hin mirkaneessinu. Hanga seerri hojiirra jiru hayyamutti, wabiiwwan ulaagaalee kana keessatti ifatti hin ibsamne ni haalla.',
          'Hanga seerri hojiirra jiru hayyamutti, RelayVault miidhaa kallattiin hin taane, tasa uumame, addaa ykn bu’aa irraa madduuf itti hin gaafatamu. Ulaagaan kamiyyuu itti gaafatamummaa seerri hojiirra jiru akka hin daangessine nu dhowwu hin daangessu.',
        ],
      },
      ending: {
        title: 'Fayyadama dhaabuu fi quunnamtii',
        contactLead: 'Yoomiyyuu RelayVault fayyadamuu dhaabuu dandeessa. Cufuun herregaa ofiin hin raawwatamu; cufuu gaafachuuf ykn ulaagaalee kana gaafachuuf imeeliidhaan nu qunnami: ',
      },
    },
  },
  ti: {
    metaTitle: 'ውዕላት ኣገልግሎት | RelayVault',
    metaDescription: 'መምርሒታት ንምድላውን ንምክፋልን፣ ብመደብ ዝግበሩ ምርግጋጻት ንምጥቃምን ዝምልከቱ ውዕላት RelayVault።',
    title: 'ውዕላት ኣገልግሎት',
    introduction: 'እዞም ውዕላት ንRelayVault ንምጥቃም ዝምልከቱ ሕግታት ይገልጹ። ኣካውንት ብምፍጣር ወይ ኣገልግሎት ብምጥቃም ትሰማማዕሎም።',
    effectiveDate: '24 ዲሰምበር 2026',
    sections: {
      service: {
        title: 'እቲ ኣገልግሎት',
        paragraphs: [
          'RelayVault መምርሒታት ከተዳሉን ብኢመይል ሊንክታት ምስ ዝመረጽካዮም ተቐበልቲ ከተካፍልን የኽእለካ። ተደጋጋሚ ምርግጋጻት እውን ክትሰርዕ ትኽእል። ሓደ እንተ ሰኣንካ፣ RelayVault ኣብ ጸጋ ግዜኡ መዘኻኸሪታት ክልእኽ ይኽእል፤ እቲ ግዜ ቅድሚ ምውዳኡ እንተ ዘይረጋገጽካ ድማ ንዝተረጋገጹ ርክባት ግዜኡ ዝተወሰነ መእተዊ ክህብ ይኽእል።',
          'RelayVault ንርክብን ምድላው መደብን ዝጠቅም እዩ። ድሕነት ኣይከታተልን፣ ናይ ህጹጽ እዋን ወይ ሕክምናዊ ምላሽ ኣይህብን። ምርግጋጽ ምስኣን ሓደ ሰብ ኣብ ሓደጋ ከም ዘሎ ኣየርእን። ህጹጽ ሓገዝ እንተ ደሊኻ፣ ናይ ህጹጽ ኣገልግሎት ወይ ሓደ ሰብ ብቐጥታ ርኸብ።',
        ],
      },
      account: {
        title: 'ኣካውንትን ድሕነትን',
        body:
          'ኣብ እትነብረሉ ቦታ ነዞም ውዕላት ብሕጊ ክትቅበል ብቑዕ ክትከውን ኣለካ። እትቆጻጸሮ ኣድራሻ ኢመይል ተጠቐም፣ ቃል ምስጢርካን ናይ ብዙሕ ደረጃ ምርግጋጽ ኮዳት መልሶ ምርካብን ብምስጢር ሓሉ፣ ዝርዝራት ኣካውንትካ ድማ ኣዘምን። ብኣካውንትካ ንዝግበር ንጥፈት ተሓታቲ ኢኻ፤ ዘይተፈቕደ ምእታው እንተ ጠርጢርካ ቀልጢፍካ ኣፍልጠና።',
      },
      instructions: {
        title: 'መምርሒታትን ሊንክታትን',
        ownership:
          'ናይቲ እተቕርቦ ትሕዝቶ ዋንነት ናትካ እዩ። ትኽክለኛነቱን ሕጋውነቱን፣ ከምኡውን ንምክፋሉ ፍቓድ ከም ዘለካን ተሓታቲ ኢኻ። ቅድሚ ምልኣኽካ ኣድራሻታት ተቐበልቲ ኣረጋግጽ።',
        privacyLead:
          'እትመርጾም ባህርያት ንምቕራብ፣ ኣገልግሎት ንምሕላውን ተዛማዲ መልእኽታት ኣገልግሎት ንምልኣኽን ከም ዘድሊ ትሕዝቶኻ ከነተኣናግድ፣ ከነኢንክሪፕት፣ ከነስርሕ፣ ከነርኢን ከነመሓላልፍን RelayVault ትፈቕደሉ። ናይና ',
        privacyLink: 'ናይ ብሕትውና መምርሒ',
        privacyTail: ' ውልቃዊ ሓበሬታ ብኸመይ ከም እንሕዞ ይገልጽ።',
        access:
          'ሊንክ መእተዊ ዘለዎ ዝኾነ ሰብ እቲ ሊንክ ክሳብ ዝውዳእ፣ ደረት ምኽፋቱ ዝበጽሕ ወይ መእተዊኡ ዝቋረጽ ትሕዝቶኡ ክርኢ ይኽእል። መእተዊ ሊንክ ምቁራጽ ብእኡ ዝግበር ናይ መጻኢ ምእታው የቋርጽ፤ ኣቐዲሙ ዝተራእየ ወይ ዝተቐድሐ ሓበሬታ ግን ክመልሶ ኣይክእልን።',
        deletion:
          'ምስግጋር መምርሒ ከተቋርጽ ወይ ክትስርዝ ትኽእል፤ ብመደብ ዝግበር ምርግጋጽ ከተደርግሕ ወይ ክትስርዝ፣ ርክባት ድማ ከተልግስ ትኽእል። ምስግጋር ወይ መደብ ምስራዝ ሊንክታቱ የሰናኽል፣ መምርሒታቱን መልጎማቱን ካብ ንጡፋት መዝገባት ኣገልግሎት የልግሶም። ድሮ ዝተላእኩ ኢመይላት ክንመልስ ኣይንኽእልን።',
      },
      acceptableUse: {
        title: 'ቅቡል ኣጠቓቕማ',
        paragraphs: [
          'RelayVault ንሕጊ ወይ መሰል ካልእ ሰብ ንምጥሓስ፣ ንሓደ ሰብ ንምፍርራሕ ወይ ንምጉዳእ፣ ዘይተደልዩ መልእኽታት ንምልኣኽ፣ ጎዳኢ ትሕዝቶ ንምዝርጋሕ፣ ኣገልግሎት ንምርባሽ ወይ መቆጻጸሪታት ድሕነት ንምሕላፍ ኣይትጠቐመሉ።',
          'ዘይግቡእ ኣጠቓቕማ፣ ሓደጋ ድሕነት፣ ሕጋዊ ግዴታታት ወይ ከቢድ ጥሕሰት እዞም ውዕላት ንምፍታሕ መእተዊ ክንገድብ ወይ ክንኣግድ ንኽእል። ኣብ ዝከኣል እዋን ምኽንያቱ ክንገልጽን ነቲ ጉዳይ ንምፍታሕ ዕድል ክንህበካን ኢና።',
        ],
      },
      availability: {
        title: 'ምርካብን ኣቕረብትን',
        body:
          'RelayVault ንምትእንጋድ፣ ምዕቃብ፣ ኢመይልን ኣማራጺ ምእታው Googleን ኣብ ኣገልግሎታት ሳልሳይ ወገን ይምርኮስ። ጸገማት ኔትወርክ ወይ ኣቕራቢ ባህርያት፣ ኢመይል ወይ ብመደብ ዝግበሩ ስራሓት ከደናጉዩ ወይ ከቋርጹ ይኽእሉ። ውዕላትን ኣሰራርሓ ብሕትውናን እቶም ኣቕረብቲ እውን ኣብ ኣገልግሎታቶም ይምልከቱ።',
      },
      ownership: {
        title: 'ዋንነትን ለውጥታትን',
        paragraphs: [
          'ስም RelayVault፣ ምልክት ንግዲ፣ ሶፍትዌርን ዲዛይንን ናይ ኣካያዲ ኣገልግሎት ወይ ፈቓድ ሰጠትቱ እዩ። እዞም ውዕላት ዋንነቶም ኣይህቡኻን።',
          'ኣገልግሎት እንተ ተቐይሩ ባህርያት ክንቅይርን እዞም ውዕላት ከነሐድስን ንኽእል። ዝተሐደሰ ዕለት ተፈጻሚነት ክንሕትምን ኣገደስቲ ለውጥታት ብኣገልግሎት ወይ ብኢመይል ከነፍልጠካን ኢና። ተግባራዊ ሕጊ ስምምዕካ እንተ ደልዩ፣ ዝተሐደሱ ውዕላት ቅድሚ ምትግባሮም ክንሓተካ ኢና። ለውጢ እንተ ዘይተሰማሚዕካሉ፣ RelayVault ምጥቃም ኣቋርጽ።',
        ],
      },
      liability: {
        title: 'ምንጻግ ዋሕስን ተሓታትነትን',
        paragraphs: [
          'RelayVault ከም ዘለዎ ኩነታት ይቐርብ። ዘይተቛረጸ ስራሕ፣ ኢመይል ብዓወት ምብጻሕ ወይ ተቐባሊ መምርሒ ከም ዝኸፍት ወይ ተግባር ከም ዝወስድ ኣየረጋግጽን። ተግባራዊ ሕጊ ክሳብ ዝፈቕዶ፣ ኣብዞም ውዕላት ብግልጺ ዘይተገልጹ ዋሕስታት ንነጽግ።',
          'ተግባራዊ ሕጊ ክሳብ ዝፈቕዶ፣ RelayVault ብተዘዋዋሪ፣ ብኣጋጣሚ፣ ፍሉይ ወይ ከም ሳዕቤን ንዝመጽእ ክሳራ ሓላፍነት ኣይወስድን። ኣብዞም ውዕላት ዝኾነ ነገር ተግባራዊ ሕጊ ክንገድቦ ዘይፈቕደና ሓላፍነት ኣይገድብን።',
        ],
      },
      ending: {
        title: 'ኣጠቓቕማ ምቁራጽን ርክብን',
        contactLead: 'RelayVault ምጥቃም ኣብ ዝኾነ እዋን ከተቋርጽ ትኽእል። ኣካውንት ምዕጻው ባዕልኻ ኣይከኣልን፤ ንምዕጻው ንምሕታት ወይ ብዛዕባ እዞም ውዕላት ንምሕታት ብኢመይል ርኸበና፦ ',
      },
    },
  },
};
