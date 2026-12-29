import type { LanguageCode } from './i18n';

export type DashboardCopy = {
  description: string;
  create: string;
  disclaimer: string;
  loading: string;
  sharedLoadTitle: string;
  scheduledLoadTitle: string;
  scheduledTitle: string;
  connectionError: string;
  requestError: string;
  tryAgain: string;
  searchLabel: string;
  searchPlaceholder: string;
  filterBy: string;
  clearFilters: string;
  deleteAllMatchingAria: string;
  deleteAllAria: string;
  loadBeforeDeleteMatching: string;
  loadBeforeDeleteAll: string;
  deleteAllMatching: string;
  deleteAll: string;
  listLabel: string;
  recordCaption: string;
  title: string;
  releaseMethod: string;
  allMethods: string;
  shareDirect: string;
  afterMissedCheckIn: string;
  status: string;
  allStatuses: string;
  recipients: string;
  updated: string;
  expires: string;
  emptyFiltered: string;
  emptyLoad: string;
  emptyCreate: string;
  noMatchSummary: string;
  sharedUnavailableSummary: string;
  emptySummary: string;
  showingSummary: string;
  pageLabel: string;
  pageOf: string;
  previous: string;
  next: string;
  emptyTitle: string;
  emptyDescription: string;
  deleteItem: string;
  deleteMatchingTitle: string;
  deleteAllTitle: string;
  deleteItemTitle: string;
  deleteMatchingLabel: string;
  deleteAllLabel: string;
  deleteItemLabel: string;
  cancel: string;
  working: string;
  deleteMatchingOne: string;
  deleteMatchingMany: string;
  deleteAllOne: string;
  deleteAllMany: string;
  deleteSingleItem: string;
  recallWarning: string;
  deleteErrorRecentTitle: string;
  deleteErrorSignInTitle: string;
  deleteErrorTitle: string;
  noInstructionsDeleted: string;
  recentSignInMessage: string;
  sessionMessage: string;
  actionUnavailableMessage: string;
  itemNotFoundMessage: string;
  rateLimitedMessage: string;
  serverErrorMessage: string;
  signOutAndSignIn: string;
  signingOut: string;
  alreadyDeletedAll: string;
  deletedCount: string;
  alreadyDeletedMatching: string;
  deletedOnlyMatching: string;
  deletedAllMatching: string;
  deletedSomeMatching: string;
  alreadyDeletedItem: string;
  deletedItem: string;
  statuses: Record<string, string>;
};

export const dashboardCopy: Record<LanguageCode, DashboardCopy> = {
  en: {
    description: 'Share instructions directly or release them to confirmed contacts after a missed check-in and grace period.',
    create: 'Create instructions',
    disclaimer: 'A missed check-in is a reason for trusted contacts to check on you, not proof of an emergency. RelayVault is not an emergency-response service.',
    loading: 'Loading your instructions',
    sharedLoadTitle: 'Shared instructions could not be loaded',
    scheduledLoadTitle: 'Scheduled instructions could not be loaded',
    scheduledTitle: 'Scheduled instructions',
    connectionError: 'Check your connection and try again.',
    requestError: 'Check the information and try again.',
    tryAgain: 'Try again',
    searchLabel: 'Search instructions',
    searchPlaceholder: 'Title or email address',
    filterBy: 'Filter by {label}',
    clearFilters: 'Clear filters',
    deleteAllMatchingAria: 'Delete all matching instructions',
    deleteAllAria: 'Delete all instructions',
    loadBeforeDeleteMatching: 'Load all instruction data before deleting matching results',
    loadBeforeDeleteAll: 'Load all instructions before deleting all',
    deleteAllMatching: 'Delete all matching',
    deleteAll: 'Delete all',
    listLabel: 'Instructions list',
    recordCaption: 'Instruction records',
    title: 'Title',
    releaseMethod: 'Release method',
    allMethods: 'All methods',
    shareDirect: 'Share directly',
    afterMissedCheckIn: 'After a missed check-in',
    status: 'Status',
    allStatuses: 'All statuses',
    recipients: 'Recipients',
    updated: 'Updated',
    expires: 'Expires',
    emptyFiltered: 'Change or clear a filter to see instructions.',
    emptyLoad: 'Shared instructions could not be loaded.',
    emptyCreate: 'Create instructions to add them to this list.',
    noMatchSummary: 'No instructions match your search and filters.',
    sharedUnavailableSummary: 'Shared instructions are unavailable.',
    emptySummary: 'No instructions yet.',
    showingSummary: 'Showing {start}–{end} of {count} {instructionWord}',
    pageLabel: 'Instructions pages',
    pageOf: 'Page {page} of {count}',
    previous: 'Previous',
    next: 'Next',
    emptyTitle: 'No instructions yet',
    emptyDescription: 'Prepare instructions to share directly or release after a missed check-in.',
    deleteItem: 'Delete {title}',
    deleteMatchingTitle: 'Delete all matching instructions?',
    deleteAllTitle: 'Delete all instructions?',
    deleteItemTitle: 'Delete this instruction?',
    deleteMatchingLabel: 'Delete all matching',
    deleteAllLabel: 'Delete all',
    deleteItemLabel: 'Delete instruction',
    cancel: 'Cancel',
    working: 'Working…',
    deleteMatchingOne: 'This permanently deletes the only instruction matching your current search and filters, including its saved content and attachments. Any active links will stop working.',
    deleteMatchingMany: 'This permanently deletes all {count} instructions matching your current search and filters, including those on other pages. Their saved content and attachments will be removed, and active links will stop working.',
    deleteAllOne: 'This permanently deletes your only instruction and its saved content and attachments. Any active links will stop working.',
    deleteAllMany: 'This permanently deletes all {count} instructions, including those on other pages. Their saved content and attachments will be removed, and active links will stop working.',
    deleteSingleItem: 'This permanently deletes “{title}”, including its saved content and attachments. Any active links will stop working.',
    recallWarning: 'Emails already sent or being sent can’t be recalled.',
    deleteErrorRecentTitle: 'Recent sign-in required',
    deleteErrorSignInTitle: 'Sign-in required',
    deleteErrorTitle: 'Instructions could not be deleted',
    noInstructionsDeleted: 'No instructions were deleted.',
    recentSignInMessage: 'Sign in again to confirm your identity, then try this action again.',
    sessionMessage: 'Your session needs attention. Sign in again to continue.',
    actionUnavailableMessage: 'This action is not available yet. Check your email or account access.',
    itemNotFoundMessage: 'We could not find that item.',
    rateLimitedMessage: 'There have been too many attempts. Wait a little, then try again.',
    serverErrorMessage: 'RelayVault could not complete that request. Try again shortly.',
    signOutAndSignIn: 'Sign out and sign in again',
    signingOut: 'Signing out…',
    alreadyDeletedAll: 'These instructions were already deleted. The list has been refreshed.',
    deletedCount: 'Deleted {count} {instructionWord}.',
    alreadyDeletedMatching: 'These matching instructions were already deleted. The list has been refreshed.',
    deletedOnlyMatching: 'Deleted the only matching instruction.',
    deletedAllMatching: 'Deleted all {count} matching instructions.',
    deletedSomeMatching: 'Deleted {deleted} of {total} matching instructions. The list has been refreshed.',
    alreadyDeletedItem: 'This instruction was already deleted. The list has been refreshed.',
    deletedItem: 'Deleted “{title}”.',
    statuses: {
      Draft: 'Draft', Active: 'Active', Opened: 'Opened', Expired: 'Expired', Revoked: 'Revoked',
      'Not set up': 'Not set up', 'Setup needed': 'Setup needed', 'Awaiting confirmation': 'Awaiting confirmation',
      'On schedule': 'On schedule', Overdue: 'Overdue', Released: 'Released', Paused: 'Paused',
      'Status unavailable': 'Status unavailable', Unavailable: 'Unavailable',
    },
  },
  am: {
    description: 'መመሪያዎችን በቀጥታ ያጋሩ ወይም የጊዜ ማረጋገጫ ካመለጠ እና የተጠባባቂ ጊዜው ካበቃ በኋላ ለተረጋገጡ እውቂያዎች እንዲደርሱ ያዘጋጁ።',
    create: 'መመሪያዎችን ይፍጠሩ',
    disclaimer: 'የጊዜ ማረጋገጫ ማለፉ የታመኑ እውቂያዎች እንዲጠይቁዎት ምክንያት ነው፤ ድንገተኛ አደጋ መኖሩን አያረጋግጥም። RelayVault የአደጋ ጊዜ ምላሽ አገልግሎት አይደለም።',
    loading: 'መመሪያዎችዎ በመጫን ላይ ናቸው',
    sharedLoadTitle: 'የተጋሩ መመሪያዎችን መጫን አልተቻለም',
    scheduledLoadTitle: 'በጊዜ የተያዙ መመሪያዎችን መጫን አልተቻለም', scheduledTitle: 'በጊዜ የተያዙ መመሪያዎች',
    connectionError: 'የኢንተርኔት ግንኙነትዎን ያረጋግጡና እንደገና ይሞክሩ።',
    requestError: 'መረጃውን ያረጋግጡና እንደገና ይሞክሩ።',
    tryAgain: 'እንደገና ይሞክሩ',
    searchLabel: 'መመሪያዎችን ይፈልጉ',
    searchPlaceholder: 'ርዕስ ወይም የኢሜይል አድራሻ',
    filterBy: 'በ{label} አጣራ',
    clearFilters: 'ማጣሪያዎችን አጽዳ',
    deleteAllMatchingAria: 'የሚዛመዱ መመሪያዎችን በሙሉ ሰርዝ',
    deleteAllAria: 'ሁሉንም መመሪያዎች ሰርዝ',
    loadBeforeDeleteMatching: 'የሚዛመዱ ውጤቶችን ከመሰረዝዎ በፊት ሁሉንም መመሪያዎች ይጫኑ',
    loadBeforeDeleteAll: 'ሁሉንም ከመሰረዝዎ በፊት መመሪያዎችን ይጫኑ',
    deleteAllMatching: 'የሚዛመዱትን ሁሉ ሰርዝ',
    deleteAll: 'ሁሉንም ሰርዝ',
    listLabel: 'የመመሪያዎች ዝርዝር',
    recordCaption: 'የመመሪያዎች መዝገቦች',
    title: 'ርዕስ',
    releaseMethod: 'የመላኪያ ዘዴ',
    allMethods: 'ሁሉም ዘዴዎች',
    shareDirect: 'በቀጥታ አጋራ',
    afterMissedCheckIn: 'የጊዜ ማረጋገጫ ካለፈ በኋላ',
    status: 'ሁኔታ',
    allStatuses: 'ሁሉም ሁኔታዎች',
    recipients: 'ተቀባዮች',
    updated: 'የተዘመነው',
    expires: 'የሚያበቃው',
    emptyFiltered: 'መመሪያዎችን ለማየት ማጣሪያውን ይቀይሩ ወይም ያጽዱ።',
    emptyLoad: 'የተጋሩ መመሪያዎችን መጫን አልተቻለም።',
    emptyCreate: 'ወደዚህ ዝርዝር ለመጨመር መመሪያዎችን ይፍጠሩ።',
    noMatchSummary: 'ከፍለጋዎ እና ከማጣሪያዎቹ ጋር የሚዛመድ መመሪያ የለም።',
    sharedUnavailableSummary: 'የተጋሩ መመሪያዎች አይገኙም።',
    emptySummary: 'እስካሁን ምንም መመሪያ የለም።',
    showingSummary: 'ከ {count} መመሪያዎች ውስጥ {start}–{end} እየታዩ ነው',
    pageLabel: 'የመመሪያዎች ገጾች',
    pageOf: 'ገጽ {page} ከ {count}',
    previous: 'ቀዳሚ', next: 'ቀጣይ',
    emptyTitle: 'እስካሁን ምንም መመሪያ የለም',
    emptyDescription: 'በቀጥታ ለማጋራት ወይም የጊዜ ማረጋገጫ ካለፈ በኋላ ለመላክ መመሪያ ያዘጋጁ።',
    deleteItem: '{title} ሰርዝ',
    deleteMatchingTitle: 'የሚዛመዱትን መመሪያዎች በሙሉ ይሰረዙ?',
    deleteAllTitle: 'ሁሉንም መመሪያዎች ይሰረዙ?',
    deleteItemTitle: 'ይህን መመሪያ ይሰረዙ?',
    deleteMatchingLabel: 'የሚዛመዱትን ሁሉ ሰርዝ', deleteAllLabel: 'ሁሉንም ሰርዝ', deleteItemLabel: 'መመሪያውን ሰርዝ',
    cancel: 'ይቅር', working: 'በመስራት ላይ…',
    deleteMatchingOne: 'ከአሁኑ ፍለጋና ማጣሪያ ጋር የሚዛመደውን ብቸኛ መመሪያ፣ የተቀመጠውን ይዘትና አባሪዎችን ጨምሮ፣ ለዘላለም ይሰርዛል። ያሉ አገናኞችም አይሰሩም።',
    deleteMatchingMany: 'ከአሁኑ ፍለጋና ማጣሪያ ጋር የሚዛመዱትን {count} መመሪያዎች በሙሉ፣ በሌሎች ገጾች ያሉትንም ጨምሮ፣ ለዘላለም ይሰርዛል። የተቀመጡ ይዘቶቻቸውና አባሪዎቻቸው ይወገዳሉ፤ ያሉ አገናኞችም አይሰሩም።',
    deleteAllOne: 'ብቸኛውን መመሪያ ከተቀመጠው ይዘትና አባሪዎች ጋር ለዘላለም ይሰርዛል። ያሉ አገናኞችም አይሰሩም።',
    deleteAllMany: 'በሌሎች ገጾች ያሉትን ጨምሮ {count} መመሪያዎችን በሙሉ ለዘላለም ይሰርዛል። የተቀመጡ ይዘቶቻቸውና አባሪዎቻቸው ይወገዳሉ፤ ያሉ አገናኞችም አይሰሩም።',
    deleteSingleItem: '“{title}” ከተቀመጠው ይዘትና አባሪዎች ጋር ለዘላለም ይሰርዛል። ያሉ አገናኞችም አይሰሩም።',
    recallWarning: 'የተላኩ ወይም በመላክ ላይ ያሉ ኢሜይሎችን መመለስ አይቻልም።',
    deleteErrorRecentTitle: 'በቅርቡ መግባት ያስፈልጋል', deleteErrorSignInTitle: 'መግባት ያስፈልጋል', deleteErrorTitle: 'መመሪያዎችን መሰረዝ አልተቻለም',
    noInstructionsDeleted: 'ምንም መመሪያ አልተሰረዘም።',
    recentSignInMessage: 'ማንነትዎን ለማረጋገጥ እንደገና ይግቡና ይህን እርምጃ ይሞክሩ።',
    sessionMessage: 'የመግቢያ ክፍለ ጊዜዎ ማረጋገጫ ይፈልጋል። ለመቀጠል እንደገና ይግቡ።',
    actionUnavailableMessage: 'ይህ እርምጃ አሁን አይገኝም። ኢሜይልዎን ወይም የመለያ ፈቃድዎን ያረጋግጡ።',
    itemNotFoundMessage: 'ይህን ንጥል ማግኘት አልተቻለም።', rateLimitedMessage: 'ብዙ ሙከራዎች ተደርገዋል። ጥቂት ጊዜ ይጠብቁና እንደገና ይሞክሩ።',
    serverErrorMessage: 'RelayVault ጥያቄውን ማጠናቀቅ አልቻለም። ከጥቂት ጊዜ በኋላ እንደገና ይሞክሩ።',
    signOutAndSignIn: 'ይውጡና እንደገና ይግቡ', signingOut: 'በመውጣት ላይ…',
    alreadyDeletedAll: 'እነዚህ መመሪያዎች ከዚህ በፊት ተሰርዘዋል። ዝርዝሩ ታድሷል።', deletedCount: 'መመሪያዎች {count} ተሰርዘዋል።',
    alreadyDeletedMatching: 'የሚዛመዱት መመሪያዎች ከዚህ በፊት ተሰርዘዋል። ዝርዝሩ ታድሷል።',
    deletedOnlyMatching: 'ብቸኛው የሚዛመድ መመሪያ ተሰርዟል።', deletedAllMatching: 'የሚዛመዱት {count} መመሪያዎች በሙሉ ተሰርዘዋል።',
    deletedSomeMatching: 'ከሚዛመዱት {total} መመሪያዎች {deleted} ተሰርዘዋል። ዝርዝሩ ታድሷል።',
    alreadyDeletedItem: 'ይህ መመሪያ ከዚህ በፊት ተሰርዟል። ዝርዝሩ ታድሷል።', deletedItem: '“{title}” ተሰርዟል።',
    statuses: {
      Draft: 'ረቂቅ', Active: 'ንቁ', Opened: 'ተከፍቷል', Expired: 'ጊዜው አልፏል', Revoked: 'ተሰርዟል',
      'Not set up': 'አልተዘጋጀም', 'Setup needed': 'ማዘጋጀት ያስፈልጋል', 'Awaiting confirmation': 'ማረጋገጫ በመጠባበቅ ላይ',
      'On schedule': 'በመርሃ ግብሩ መሠረት', Overdue: 'ጊዜው አልፏል', Released: 'ተላልፏል', Paused: 'ቆሟል',
      'Status unavailable': 'ሁኔታው አይገኝም', Unavailable: 'አይገኝም',
    },
  },
  om: {
    description: 'Qajeelfamoota kallattiin qoodi yookaan mirkaneessuu yoo dhiistee fi yeroon eeggannoo darbe, namoota mirkanaa’aniif akka kennaman qindeessi.',
    create: 'Qajeelfama uumi',
    disclaimer: 'Mirkaneessuu dhiisuun namoonni amanamoon si gaafachuuf sababii dha; balaa hatattamaa ta’uu isaa hin mirkaneessu. RelayVault tajaajila deebii hatattamaa miti.',
    loading: 'Qajeelfamoonni kee fe’amaa jiru',
    sharedLoadTitle: 'Qajeelfamoota qoodaman fe’uun hin danda’amne', scheduledLoadTitle: 'Qajeelfamoota yeroo murtaa’anii fe’uun hin danda’amne', scheduledTitle: 'Qajeelfamoota yeroo murtaa’anii',
    connectionError: 'Walitti dhufeenya kee mirkaneeffadhuutii irra deebi’ii yaali.', requestError: 'Odeeffannoo kee mirkaneeffadhuutii irra deebi’ii yaali.', tryAgain: 'Irra deebi’ii yaali',
    searchLabel: 'Qajeelfamoota barbaadi', searchPlaceholder: 'Mata-duree yookaan teessoo imeelii', filterBy: '{label} irratti filteeri', clearFilters: 'Filannoowwan qulqulleessi',
    deleteAllMatchingAria: 'Qajeelfamoota wal-siman hunda haqi', deleteAllAria: 'Qajeelfamoota hunda haqi',
    loadBeforeDeleteMatching: 'Bu’aa wal-siman haquu dura qajeelfamoota hunda fe’i', loadBeforeDeleteAll: 'Hunda haquu dura qajeelfamoota fe’i',
    deleteAllMatching: 'Wal-siman hunda haqi', deleteAll: 'Hunda haqi', listLabel: 'Tarree qajeelfamootaa', recordCaption: 'Galmee qajeelfamootaa',
    title: 'Mata-duree', releaseMethod: 'Mala kennuu', allMethods: 'Mala hunda', shareDirect: 'Kallattiin qoodi', afterMissedCheckIn: 'Mirkaneessuu erga dhiistee booda',
    status: 'Haala', allStatuses: 'Haala hunda', recipients: 'Fudhattoota', updated: 'Kan haaromfame', expires: 'Yeroon isaa xumurama',
    emptyFiltered: 'Qajeelfamoota argachuuf filannoo jijjiiri yookaan qulqulleessi.', emptyLoad: 'Qajeelfamoota qoodaman fe’uun hin danda’amne.',
    emptyCreate: 'Tarree kana irratti dabaluuf qajeelfama uumi.', noMatchSummary: 'Qajeelfamni barbaacha fi filannoowwan kee wajjin wal-simu hin jiru.',
    sharedUnavailableSummary: 'Qajeelfamoonni qoodaman hin argaman.', emptySummary: 'Ammaaf qajeelfamni hin jiru.',
    showingSummary: 'Qajeelfamoota {count} keessaa {start}–{end} agarsiisaa jira', pageLabel: 'Fuulota qajeelfamootaa', pageOf: 'Fuula {page} keessaa {count}', previous: 'Kan duraa', next: 'Kan itti aanu',
    emptyTitle: 'Ammaaf qajeelfamni hin jiru', emptyDescription: 'Kallattiin qooduuf yookaan mirkaneessuu erga dhiistee booda kennuuf qajeelfama qopheessi.',
    deleteItem: '{title} haqi', deleteMatchingTitle: 'Qajeelfamoota wal-siman hunda haquu?', deleteAllTitle: 'Qajeelfamoota hunda haquu?', deleteItemTitle: 'Qajeelfama kana haquu?',
    deleteMatchingLabel: 'Wal-siman hunda haqi', deleteAllLabel: 'Hunda haqi', deleteItemLabel: 'Qajeelfama haqi',
    cancel: 'Dhiisi', working: 'Hojii irra…',
    deleteMatchingOne: 'Qajeelfama barbaacha fi filannoowwan ammaa kee wajjin wal-simu tokkicha, qabiyyee fi faayiloota dabalataa isaa dabalatee, bara baraaf haqa. Hidhoowwan hojii irra jiran hin hojjetan.',
    deleteMatchingMany: 'Qajeelfamoota {count} barbaacha fi filannoowwan ammaa kee wajjin wal-siman hunda, kanneen fuula biraa irra jiran dabalatee, bara baraaf haqa. Qabiyyee fi faayiloonni dabalataa isaanii ni haqamu; hidhoowwan hojii irra jiran hin hojjetan.',
    deleteAllOne: 'Qajeelfama kee tokkicha qabiyyee fi faayiloota dabalataa isaa wajjin bara baraaf haqa. Hidhoowwan hojii irra jiran hin hojjetan.',
    deleteAllMany: 'Qajeelfamoota {count} hunda, kanneen fuula biraa irra jiran dabalatee, bara baraaf haqa. Qabiyyee fi faayiloonni dabalataa isaanii ni haqamu; hidhoowwan hojii irra jiran hin hojjetan.',
    deleteSingleItem: '“{title}” qabiyyee fi faayiloota dabalataa isaa wajjin bara baraaf haqa. Hidhoowwan hojii irra jiran hin hojjetan.',
    recallWarning: 'Imeelii ergame yookaan ergaa jiru deebisanii dhaabuu hin danda’amu.',
    deleteErrorRecentTitle: 'Dhiheenya kana seenuun barbaachisa', deleteErrorSignInTitle: 'Seenuun barbaachisa', deleteErrorTitle: 'Qajeelfamoota haquun hin danda’amne',
    noInstructionsDeleted: 'Qajeelfamni hin haqamne.', recentSignInMessage: 'Een­yummaa kee mirkaneessuuf irra deebi’ii seeni, achiis irra deebi’ii yaali.',
    sessionMessage: 'Yeroon seensa kee mirkaneessuu barbaada. Itti fufuuf irra deebi’ii seeni.', actionUnavailableMessage: 'Gochoonni kun amma hin danda’amu. Imeelii yookaan hayyama herrega kee mirkaneeffadhu.',
    itemNotFoundMessage: 'Wantichi hin argamne.', rateLimitedMessage: 'Yaalii baay’een taasifameera. Xiqqoo eeggadhuutii irra deebi’ii yaali.', serverErrorMessage: 'RelayVault gaaffii kana xumuru hin dandeenye. Boodarra irra deebi’ii yaali.',
    signOutAndSignIn: 'Ba’iitii irra deebi’ii seeni', signingOut: 'Baa’aa jira…', alreadyDeletedAll: 'Qajeelfamoonni kun duraan haqamaniiru. Tarreen haaromfameera.',
    deletedCount: 'Qajeelfamoota {count} haqaman.', alreadyDeletedMatching: 'Qajeelfamoonni wal-siman kun duraan haqamaniiru. Tarreen haaromfameera.',
    deletedOnlyMatching: 'Qajeelfamni wal-simu tokkichi haqameera.', deletedAllMatching: 'Qajeelfamoonni wal-siman {count} hundi haqamaniiru.',
    deletedSomeMatching: 'Qajeelfamoota wal-siman {total} keessaa {deleted} haqamaniiru. Tarreen haaromfameera.', alreadyDeletedItem: 'Qajeelfamni kun duraan haqameera. Tarreen haaromfameera.', deletedItem: '“{title}” haqameera.',
    statuses: {
      Draft: 'Qabiyyee jalqabaa', Active: 'Hojii irra', Opened: 'Banameera', Expired: 'Yeroon isaa darbe', Revoked: 'Haqumeera',
      'Not set up': 'Hin qophoofne', 'Setup needed': 'Qopheessuun barbaachisa', 'Awaiting confirmation': 'Mirkaneessa eeggachaa jira',
      'On schedule': 'Sagantaa irra jira', Overdue: 'Yeroon isaa darbe', Released: 'Kennameera', Paused: 'Dhaabbateera',
      'Status unavailable': 'Haalli hin argamu', Unavailable: 'Hin argamu',
    },
  },
  ti: {
    description: 'መምርሒታት ብቐጥታ ኣካፍል ወይ ምርግጋጽ ግዜ ምስ ሓለፈን ናይ ምጽባይ ግዜ ምስ ተወድአን፣ ናብ ዝተረጋገጹ ርክባት ክበጽሑ ኣዳልዎም።',
    create: 'መምርሒታት ፍጠር',
    disclaimer: 'ምርግጋጽ ግዜ ምሕላፉ፣ እሙናት ርክባት ክሓቱኻ ምኽንያት እዩ፤ ህጹጽ ሓደጋ ከም ዘሎ ኣየረጋግጽን። RelayVault ናይ ህጹጽ ምላሽ ኣገልግሎት ኣይኮነን።',
    loading: 'መምርሒታትካ ይጽዓኑ ኣለዉ', sharedLoadTitle: 'ዝተኻፈሉ መምርሒታት ክጽዓኑ ኣይከኣሉን',
    scheduledLoadTitle: 'ብግዜ ዝተመደቡ መምርሒታት ክጽዓኑ ኣይከኣሉን', scheduledTitle: 'ብግዜ ዝተመደቡ መምርሒታት', connectionError: 'ምትእስሳርካ ኣረጋግጽካ እንደገና ፈትን።', requestError: 'ሓበሬታኻ ኣረጋግጽካ እንደገና ፈትን።', tryAgain: 'እንደገና ፈትን',
    searchLabel: 'መምርሒታት ድለ', searchPlaceholder: 'ኣርእስቲ ወይ ኢመይል ኣድራሻ', filterBy: 'ብ{label} ኣጻርይ', clearFilters: 'መጻረዪታት ኣጽርይ',
    deleteAllMatchingAria: 'ዝሰማምዑ መምርሒታት ኩሎም ሰርዝ', deleteAllAria: 'ኩሎም መምርሒታት ሰርዝ',
    loadBeforeDeleteMatching: 'ዝሰማምዑ ውጽኢታት ቅድሚ ምስራዝካ ኩሎም መምርሒታት ጽዓን', loadBeforeDeleteAll: 'ኩሎም ቅድሚ ምስራዝካ መምርሒታት ጽዓን',
    deleteAllMatching: 'ዝሰማምዑ ኩሎም ሰርዝ', deleteAll: 'ኩሎም ሰርዝ', listLabel: 'ዝርዝር መምርሒታት', recordCaption: 'መዝገባት መምርሒታት',
    title: 'ኣርእስቲ', releaseMethod: 'ኣገባብ ምልኣኽ', allMethods: 'ኩሎም ኣገባባት', shareDirect: 'ብቐጥታ ኣካፍል', afterMissedCheckIn: 'ምርግጋጽ ግዜ ምስ ሓለፈ',
    status: 'ኩነታት', allStatuses: 'ኩሎም ኩነታት', recipients: 'ተቐበልቲ', updated: 'ዝተሓደሰ', expires: 'ዝውድኣሉ',
    emptyFiltered: 'መምርሒታት ንምርኣይ መጻረዪ ቀይር ወይ ኣጽርዮ።', emptyLoad: 'ዝተኻፈሉ መምርሒታት ክጽዓኑ ኣይከኣሉን።',
    emptyCreate: 'ናብዚ ዝርዝር ንምውሳኽ መምርሒታት ፍጠር።', noMatchSummary: 'ምስ ድለትካን መጻረዪታትካን ዝሰማማዕ መምርሒ የለን።',
    sharedUnavailableSummary: 'ዝተኻፈሉ መምርሒታት ኣይርከቡን።', emptySummary: 'ክሳብ ሕጂ መምርሒታት የለዉን።',
    showingSummary: 'ካብ {count} መምርሒታት {start}–{end} ይርአ ኣሎ', pageLabel: 'ገጻት መምርሒታት', pageOf: 'ገጽ {page} ካብ {count}', previous: 'ዝሓለፈ', next: 'ዝቕጽል',
    emptyTitle: 'ክሳብ ሕጂ መምርሒታት የለዉን', emptyDescription: 'ብቐጥታ ንምክፋል ወይ ምርግጋጽ ግዜ ምስ ሓለፈ ንምልኣኽ መምርሒ ኣዳሉ።',
    deleteItem: '{title} ሰርዝ', deleteMatchingTitle: 'ዝሰማምዑ መምርሒታት ኩሎም ይሰረዙ?', deleteAllTitle: 'ኩሎም መምርሒታት ይሰረዙ?', deleteItemTitle: 'እዚ መምርሒ ይሰረዝ?',
    deleteMatchingLabel: 'ዝሰማምዑ ኩሎም ሰርዝ', deleteAllLabel: 'ኩሎም ሰርዝ', deleteItemLabel: 'መምርሒ ሰርዝ',
    cancel: 'ኣቋርጽ', working: 'ይሰርሕ ኣሎ…',
    deleteMatchingOne: 'ምስ ሕጂ ዘሎ ድለትን መጻረዪታትን ዝሰማማዕ ሓደ መምርሒ፣ ዝተቐመጠ ትሕዝቶኡን ወሰኽቲ ፋይላቱን ሓዊስካ፣ ንሓዋሩ ይስርዞ። ንጡፋት መላግቦታት ደጊሞም ኣይሰርሑን።',
    deleteMatchingMany: 'ምስ ሕጂ ዘሎ ድለትን መጻረዪታትን ዝሰማምዑ {count} መምርሒታት፣ ኣብ ካልኦት ገጻት ዘለዉ ሓዊስካ፣ ንሓዋሩ ይስርዞም። ትሕዝቶኦምን ወሰኽቲ ፋይላቶምን ይወገዱ፤ ንጡፋት መላግቦታት ደጊሞም ኣይሰርሑን።',
    deleteAllOne: 'እቲ ሓደ መምርሒኻ ምስ ዝተቐመጠ ትሕዝቶኡን ወሰኽቲ ፋይላቱን ንሓዋሩ ይስርዞ። ንጡፋት መላግቦታት ደጊሞም ኣይሰርሑን።',
    deleteAllMany: 'ኣብ ካልኦት ገጻት ዘለዉ ሓዊስካ {count} መምርሒታት ንሓዋሩ ይስርዞም። ትሕዝቶኦምን ወሰኽቲ ፋይላቶምን ይወገዱ፤ ንጡፋት መላግቦታት ደጊሞም ኣይሰርሑን።',
    deleteSingleItem: '“{title}” ምስ ዝተቐመጠ ትሕዝቶኡን ወሰኽቲ ፋይላቱን ንሓዋሩ ይስርዞ። ንጡፋት መላግቦታት ደጊሞም ኣይሰርሑን።',
    recallWarning: 'ዝተላእኩ ወይ ይላእኩ ዘለዉ ኢመይላት ክምለሱ ኣይክእሉን።',
    deleteErrorRecentTitle: 'ቀረባ ግዜ ክትኣቱ የድሊ', deleteErrorSignInTitle: 'ክትኣቱ የድሊ', deleteErrorTitle: 'መምርሒታት ክስረዙ ኣይከኣሉን',
    noInstructionsDeleted: 'መምርሒታት ኣይተሰረዙን።', recentSignInMessage: 'መንነትካ ንምርግጋጽ እንደገና እቶ፣ ድሕሪኡ እንደገና ፈትን።',
    sessionMessage: 'ናይ ምእታው ግዜኻ ምርግጋጽ የድሊ። ንምቕጻል እንደገና እቶ።', actionUnavailableMessage: 'እዚ ተግባር ሕጂ ኣይርከብን። ኢመይልካ ወይ ፍቓድ ሕሳብካ ኣረጋግጽ።',
    itemNotFoundMessage: 'እዚ ኣቕሓ ክርከብ ኣይከኣለን።', rateLimitedMessage: 'ብዙሕ ፈተነታት ተገይሩ። ቁሩብ ተጸበ እሞ እንደገና ፈትን።',
    serverErrorMessage: 'RelayVault ነዚ ሕቶ ከማልእ ኣይከኣለን። ድሕሪ ቁሩብ ግዜ እንደገና ፈትን።',
    signOutAndSignIn: 'ውጻእ እሞ እንደገና እቶ', signingOut: 'ይወጽእ ኣሎ…', alreadyDeletedAll: 'እዞም መምርሒታት ኣቐዲሞም ተሰሪዞም እዮም። ዝርዝሩ ተሓዲሱ ኣሎ።',
    deletedCount: '{count} መምርሒታት ተሰሪዞም።', alreadyDeletedMatching: 'እቶም ዝሰማምዑ መምርሒታት ኣቐዲሞም ተሰሪዞም እዮም። ዝርዝሩ ተሓዲሱ ኣሎ።',
    deletedOnlyMatching: 'እቲ ሓደ ዝሰማማዕ መምርሒ ተሰሪዙ።', deletedAllMatching: 'ኩሎም {count} ዝሰማምዑ መምርሒታት ተሰሪዞም።',
    deletedSomeMatching: 'ካብ {total} ዝሰማምዑ መምርሒታት {deleted} ተሰሪዞም። ዝርዝሩ ተሓዲሱ ኣሎ።', alreadyDeletedItem: 'እዚ መምርሒ ኣቐዲሙ ተሰሪዙ እዩ። ዝርዝሩ ተሓዲሱ ኣሎ።', deletedItem: '“{title}” ተሰሪዙ።',
    statuses: {
      Draft: 'ረቂቕ', Active: 'ንጡፍ', Opened: 'ተኸፊቱ', Expired: 'ግዜኡ ሓሊፉ', Revoked: 'ተሰሪዙ',
      'Not set up': 'ኣይተዳለወን', 'Setup needed': 'ምድላው የድሊ', 'Awaiting confirmation': 'ምርግጋጽ ይጽበ ኣሎ',
      'On schedule': 'ብመሰረት መደብ', Overdue: 'ግዜኡ ሓሊፉ', Released: 'ተላኢኹ', Paused: 'ተኣጊዱ',
      'Status unavailable': 'ኩነታት ኣይርከብን', Unavailable: 'ኣይርከብን',
    },
  },
};

export const formatDashboardCopy = (template: string, values: Record<string, string | number> = {}) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
