import type { LanguageCode } from './i18n';

export type HandoffSetupCopy = {
  prepareTitle: string;
  createPacketTitle: string;
  createScheduledTitle: string;
  updateScheduledTitle: string;
  createPacketDescription: string;
  createScheduledDescription: string;
  updateScheduledDescription: string;
  yourInstructions: string;
  chooseDeliveryMethod: string;
  directShareDescription: string;
  missedCheckInDescription: string;
};

export const handoffSetupCopy: Record<LanguageCode, HandoffSetupCopy> = {
  en: {
    prepareTitle: 'Prepare emergency information',
    createPacketTitle: 'Create emergency packet',
    createScheduledTitle: 'Create scheduled instructions',
    updateScheduledTitle: 'Update scheduled instructions',
    createPacketDescription: 'Give each contact only the information they need.',
    createScheduledDescription: 'Write one set of instructions for all confirmed contacts.',
    updateScheduledDescription: 'Update the instructions and schedule settings.',
    yourInstructions: 'Your instructions',
    chooseDeliveryMethod: 'Choose a delivery method',
    directShareDescription: 'Choose which sections and files each person can see.',
    missedCheckInDescription: 'Confirmed contacts receive the same instructions and files after reminders and a grace period.',
  },
  am: {
    prepareTitle: 'የድንገተኛ ጊዜ መረጃ ያዘጋጁ',
    createPacketTitle: 'የድንገተኛ ጊዜ መረጃ ፓኬጅ ይፍጠሩ',
    createScheduledTitle: 'በጊዜ የሚላኩ መመሪያዎችን ይፍጠሩ',
    updateScheduledTitle: 'በጊዜ የሚላኩ መመሪያዎችን ያዘምኑ',
    createPacketDescription: 'ለእያንዳንዱ እውቂያ የሚያስፈልገውን መረጃ ብቻ ይስጡ።',
    createScheduledDescription: 'ለተረጋገጡ እውቂያዎች ሁሉ አንድ የመመሪያ ስብስብ ይጻፉ።',
    updateScheduledDescription: 'መመሪያዎቹንና የጊዜ ሰሌዳ ቅንብሮችን ያዘምኑ።',
    yourInstructions: 'መመሪያዎችዎ',
    chooseDeliveryMethod: 'የማስረከቢያ ዘዴ ይምረጡ',
    directShareDescription: 'እያንዳንዱ ሰው ማየት የሚችለውን ክፍሎችና ፋይሎች ይምረጡ።',
    missedCheckInDescription: 'አስታዋሾችና የእፎይታ ጊዜ ካለፉ በኋላ የተረጋገጡ እውቂያዎች ተመሳሳይ መመሪያዎችንና ፋይሎችን ይቀበላሉ።',
  },
  om: {
    prepareTitle: 'Odeeffannoo yeroo muddamaa qopheessi',
    createPacketTitle: 'Paakeejii odeeffannoo yeroo muddamaa uumi',
    createScheduledTitle: 'Qajeelfama yeroo murtaaʼe uumi',
    updateScheduledTitle: 'Qajeelfama yeroo murtaaʼe haaromsi',
    createPacketDescription: 'Nama tokkoon tokkoof odeeffannoo isa barbaachisu qofa kenni.',
    createScheduledDescription: 'Namoota mirkanaaʼan hundaaf tuuta qajeelfamaa tokko barreessi.',
    updateScheduledDescription: 'Qajeelfamaa fi qindaaʼina sagantaa haaromsi.',
    yourInstructions: 'Qajeelfamoota kee',
    chooseDeliveryMethod: 'Mala itti kennamu filadhu',
    directShareDescription: 'Kutaa fi faayilii namni tokko tokko arguu dandaʼu filadhu.',
    missedCheckInDescription: 'Namoonni amanamoon mirkanaaʼan yaadachiisa fi yeroo eeggannoo booda qajeelfama fi faayilii walfakkaataa argatu.',
  },
  ti: {
    prepareTitle: 'ሓበሬታ ህጹጽ ግዜ ኣዳሉ',
    createPacketTitle: 'ፓኬጅ ህጹጽ ሓበሬታ ፍጠር',
    createScheduledTitle: 'ብግዜ ዝለኣኽ መምርሒታት ፍጠር',
    updateScheduledTitle: 'ብግዜ ዝለኣኽ መምርሒታት ኣሐድስ',
    createPacketDescription: 'ንነፍሲ ወከፍ ርክብ ዘድልዮ ሓበሬታ ጥራይ ሃብ።',
    createScheduledDescription: 'ንኹሎም ዝተረጋገጹ ርክባት ሓደ ስብስብ መምርሒታት ጽሓፍ።',
    updateScheduledDescription: 'ነቶም መምርሒታትን ቅንብራት መደብን ኣሐድስ።',
    yourInstructions: 'መምርሒታትካ',
    chooseDeliveryMethod: 'ኣገባብ ምልኣኽ ምረጽ',
    directShareDescription: 'ነፍሲ ወከፍ ሰብ ክርእዮ ዝኽእል ክፋላትን ፋይላትን ምረጽ።',
    missedCheckInDescription: 'ዝተረጋገጹ ርክባት ድሕሪ መዘኻኸሪታትን ግዜ ዕረፍትን ነቲ ሓደ ዝኾነ መምርሒን ፋይላትን ይቕበሉ።',
  },
};
