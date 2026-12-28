import type { LanguageCode } from './i18n';

export type AuthCopy = {
  metaTitle: string;
  metaDescription: string;
  registerMetaTitle: string;
  registerMetaDescription: string;
  forgotMetaTitle: string;
  forgotMetaDescription: string;
  heroDescription: string;
  heroStepOne: string;
  heroStepTwo: string;
  heroTagline: string;
  home: string;
  loginTitle: string;
  loginDescription: string;
  registerTitle: string;
  registerDescription: string;
  forgotTitle: string;
  forgotDescription: string;
  sendResetLink: string;
  sendingResetRequest: string;
  resetLinkSentNotice: string;
  forgotErrorTitle: string;
  forgotRequestError: string;
  forgotServerError: string;
  tooManyResetRequests: string;
  nameOptionalLabel: string;
  nameOptionalHint: string;
  passwordHint: string;
  creatingAccount: string;
  registrationAgreementStart: string;
  registrationAgreementMiddle: string;
  registrationAgreementEnd: string;
  alreadyHaveAccount: string;
  accountReadyNotice: string;
  verificationResentNotice: string;
  verificationErrorTitle: string;
  verificationRequestError: string;
  verificationServerError: string;
  registrationErrorTitle: string;
  registrationRequestError: string;
  registrationServerError: string;
  accountExistsError: string;
  nameTooLongError: string;
  continueWithGoogle: string;
  orUseEmail: string;
  emailLabel: string;
  passwordLabel: string;
  forgotPassword: string;
  signingIn: string;
  newToRelayVault: string;
  mfaDisabledNotice: string;
  passwordChangedNotice: string;
  verifyEmailNotice: string;
  verificationPrompt: string;
  accountEmailLabel: string;
  resendVerification: string;
  loginErrorTitle: string;
  loginIncompleteError: string;
  loginCredentialsError: string;
  loginServerError: string;
  loginRequestError: string;
  tooManyLoginAttempts: string;
  validEmailError: string;
  minimumPasswordError: string;
  maximumPasswordError: string;
  mfaTitle: string;
  mfaDescription: string;
  sixDigitCodeLabel: string;
  recoveryCodeLabel: string;
  checkingCode: string;
  verifyAndSignIn: string;
  useRecoveryCode: string;
  useAuthenticatorCode: string;
  returnToSignIn: string;
  invalidMfaCode: string;
  invalidRecoveryCode: string;
  tooManyMfaAttempts: string;
  invalidMfaChallenge: string;
};

export const authCopy: Record<LanguageCode, AuthCopy> = {
  en: {
    metaTitle: 'Sign in | RelayVault',
    metaDescription: 'Sign in to RelayVault to access your private instructions and scheduled check-ins.',
    registerMetaTitle: 'Create an account | RelayVault',
    registerMetaDescription: 'Create a RelayVault account to prepare private instructions and scheduled check-ins.',
    forgotMetaTitle: 'Reset your password | RelayVault',
    forgotMetaDescription: 'Request a secure link to reset your RelayVault password.',
    heroDescription: 'RelayVault sends unique opening links to people you trust. You choose how many links can reveal your instructions.',
    heroStepOne: 'Write your instructions',
    heroStepTwo: 'Choose who receives them',
    heroTagline: 'Time-limited. Opened once. Shared with care.',
    home: 'Home',
    loginTitle: 'Welcome back',
    loginDescription: 'Sign in to see the instructions you have prepared.',
    registerTitle: 'Create your account',
    registerDescription: 'Prepare private instructions for the people you trust.',
    forgotTitle: 'Reset your password',
    forgotDescription: 'We will send a reset link if an account matches that address.',
    sendResetLink: 'Send reset link',
    sendingResetRequest: 'Sending request…',
    resetLinkSentNotice: 'If the account exists, a reset link has been sent.',
    forgotErrorTitle: 'Reset link request could not be completed',
    forgotRequestError: 'We could not send a reset link. Check the email address and try again.',
    forgotServerError: 'Try requesting a reset link again. If the problem persists, contact support.',
    tooManyResetRequests: 'There have been too many reset requests. Wait a little, then try again.',
    nameOptionalLabel: 'Name (optional)',
    nameOptionalHint: 'Optional. Shown in your account.',
    passwordHint: 'At least 6 characters; up to 72 UTF-8 bytes.',
    creatingAccount: 'Creating account…',
    registrationAgreementStart: 'By creating an account, you agree to the',
    registrationAgreementMiddle: 'and acknowledge the',
    registrationAgreementEnd: '.',
    alreadyHaveAccount: 'Already have an account?',
    accountReadyNotice: 'Your account is ready. Check your inbox for a verification link before signing in.',
    verificationResentNotice: 'If the account exists and is unverified, a verification message has been sent.',
    verificationErrorTitle: 'Verification message could not be sent',
    verificationRequestError: 'We could not send a verification message. Check the email address and try again.',
    verificationServerError: 'Try sending the verification message again. If the problem persists, contact support.',
    registrationErrorTitle: 'Account creation could not continue',
    registrationRequestError: 'We could not create the account. Check your details and try again.',
    registrationServerError: 'Try creating your account again. If the problem persists, contact support.',
    accountExistsError: 'An account with this email already exists. Sign in or use a different email.',
    nameTooLongError: 'Use a name no longer than 80 characters.',
    continueWithGoogle: 'Continue with Google',
    orUseEmail: 'or use your email',
    emailLabel: 'Email',
    passwordLabel: 'Password',
    forgotPassword: 'Forgot password?',
    signingIn: 'Signing in…',
    newToRelayVault: 'New to RelayVault?',
    mfaDisabledNotice: 'Multi-factor authentication was turned off. Sign in again to continue.',
    passwordChangedNotice: 'Your password changed. Sign in again with your new password.',
    verifyEmailNotice: 'Verify your email before signing in. Resend the message if you cannot find it.',
    verificationPrompt: 'Need a verification message?',
    accountEmailLabel: 'Account email',
    resendVerification: 'Resend verification',
    loginErrorTitle: 'Sign-in could not continue',
    loginIncompleteError: 'Sign-in could not be completed. Try again.',
    loginCredentialsError: 'The email or password was not accepted. Check both and try again.',
    loginServerError: 'Try signing in again. If the problem persists, contact support.',
    loginRequestError: 'Sign-in could not be completed. Try again.',
    tooManyLoginAttempts: 'There have been too many sign-in attempts. Wait a little, then try again.',
    validEmailError: 'Enter a valid email address.',
    minimumPasswordError: 'Use at least 6 characters.',
    maximumPasswordError: 'Use no more than 72 bytes.',
    mfaTitle: 'Verify it’s you',
    mfaDescription: 'Enter a code from your authenticator app or use one recovery code.',
    sixDigitCodeLabel: '6-digit code',
    recoveryCodeLabel: 'Recovery code',
    checkingCode: 'Checking code…',
    verifyAndSignIn: 'Verify and sign in',
    useRecoveryCode: 'Use a recovery code',
    useAuthenticatorCode: 'Use an authenticator code',
    returnToSignIn: 'Return to sign-in',
    invalidMfaCode: 'Enter the 6-digit code from your authenticator app.',
    invalidRecoveryCode: 'Enter a recovery code between 1 and 128 characters.',
    tooManyMfaAttempts: 'There have been too many verification attempts. Try again later.',
    invalidMfaChallenge: 'The code was not accepted, or this verification challenge has expired. Start sign-in again for a fresh challenge.',
  },
  am: {
    metaTitle: 'ግባ | RelayVault',
    metaDescription: 'የግል መመሪያዎችዎንና በጊዜ የታቀዱ ማረጋገጫዎችን ለማግኘት ወደ RelayVault ይግቡ።',
    registerMetaTitle: 'መለያ ይፍጠሩ | RelayVault',
    registerMetaDescription: 'የግል መመሪያዎችንና በጊዜ የታቀዱ ማረጋገጫዎችን ለማዘጋጀት የRelayVault መለያ ይፍጠሩ።',
    forgotMetaTitle: 'የይለፍ ቃል ይቀይሩ | RelayVault',
    forgotMetaDescription: 'የRelayVault የይለፍ ቃልዎን ለመቀየር የደህንነት አገናኝ ይጠይቁ።',
    heroDescription: 'RelayVault ልዩ የመክፈቻ አገናኞችን ለምታምኗቸው ሰዎች ይልካል። መመሪያዎችዎን ስንት አገናኞች ሊያሳዩ እንደሚችሉ እርስዎ ይወስናሉ።',
    heroStepOne: 'መመሪያዎችዎን ይጻፉ',
    heroStepTwo: 'ማን እንደሚቀበላቸው ይምረጡ',
    heroTagline: 'ጊዜው የተገደበ። አንድ ጊዜ ይከፈታል። በጥንቃቄ ይጋራል።',
    home: 'መነሻ',
    loginTitle: 'እንኳን ተመለሱ',
    loginDescription: 'ያዘጋጁትን መመሪያዎች ለማየት ይግቡ።',
    registerTitle: 'መለያዎን ይፍጠሩ',
    registerDescription: 'ለምታምኗቸው ሰዎች የግል መመሪያዎችን ያዘጋጁ።',
    forgotTitle: 'የይለፍ ቃልዎን ይቀይሩ',
    forgotDescription: 'አድራሻው ከመለያ ጋር ከተዛመደ የዳግም ማስጀመሪያ አገናኝ እንልካለን።',
    sendResetLink: 'የዳግም ማስጀመሪያ አገናኝ ላክ',
    sendingResetRequest: 'ጥያቄውን በመላክ ላይ…',
    resetLinkSentNotice: 'መለያው ካለ፣ የዳግም ማስጀመሪያ አገናኝ ተልኳል።',
    forgotErrorTitle: 'የዳግም ማስጀመሪያ አገናኝ ጥያቄው ሊጠናቀቅ አልቻለም',
    forgotRequestError: 'የዳግም ማስጀመሪያ አገናኝ መላክ አልተቻለም። ኢሜይሉን ያረጋግጡና እንደገና ይሞክሩ።',
    forgotServerError: 'የዳግም ማስጀመሪያ አገናኝ እንደገና ለመጠየቅ ይሞክሩ። ችግሩ ከቀጠለ ድጋፍን ያነጋግሩ።',
    tooManyResetRequests: 'ብዙ የማስጀመሪያ ጥያቄዎች ተልከዋል። ትንሽ ቆይተው እንደገና ይሞክሩ።',
    nameOptionalLabel: 'ስም (አማራጭ)',
    nameOptionalHint: 'አማራጭ ነው። በመለያዎ ላይ ይታያል።',
    passwordHint: 'ቢያንስ 6 ቁምፊዎች፤ እስከ 72 የUTF-8 ባይቶች።',
    creatingAccount: 'መለያ በመፍጠር ላይ…',
    registrationAgreementStart: 'መለያ በመፍጠርዎ፣ በ',
    registrationAgreementMiddle: 'ይስማማሉ፣ እንዲሁም',
    registrationAgreementEnd: ' እንደተቀበሉ ያረጋግጣሉ።',
    alreadyHaveAccount: 'መለያ አለዎት?',
    accountReadyNotice: 'መለያዎ ተዘጋጅቷል። የማረጋገጫ አገናኙን ለማግኘት የኢሜይል ሳጥንዎን ይመልከቱ።',
    verificationResentNotice: 'መለያው ካለና ኢሜይሉ ካልተረጋገጠ፣ የማረጋገጫ መልዕክት ተልኳል።',
    verificationErrorTitle: 'የማረጋገጫ መልዕክት ሊላክ አልቻለም',
    verificationRequestError: 'የማረጋገጫ መልዕክት መላክ አልተቻለም። የኢሜይል አድራሻውን ያረጋግጡና እንደገና ይሞክሩ።',
    verificationServerError: 'የማረጋገጫ መልዕክቱን እንደገና ለመላክ ይሞክሩ። ችግሩ ከቀጠለ ድጋፍን ያነጋግሩ።',
    registrationErrorTitle: 'መለያውን መፍጠር አልተቻለም',
    registrationRequestError: 'መለያውን መፍጠር አልተቻለም። ያስገቡትን መረጃ ያረጋግጡና እንደገና ይሞክሩ።',
    registrationServerError: 'መለያዎን እንደገና ለመፍጠር ይሞክሩ። ችግሩ ከቀጠለ ድጋፍን ያነጋግሩ።',
    accountExistsError: 'በዚህ ኢሜይል መለያ አስቀድሞ አለ። ይግቡ ወይም ሌላ ኢሜይል ይጠቀሙ።',
    nameTooLongError: 'ስሙ ከ80 ቁምፊዎች እንዳይበልጥ ያድርጉ።',
    continueWithGoogle: 'በGoogle ይቀጥሉ',
    orUseEmail: 'ወይም ኢሜይልዎን ይጠቀሙ',
    emailLabel: 'ኢሜይል',
    passwordLabel: 'የይለፍ ቃል',
    forgotPassword: 'የይለፍ ቃልዎን ረሱ?',
    signingIn: 'በመግባት ላይ…',
    newToRelayVault: 'በRelayVault አዲስ ነዎት?',
    mfaDisabledNotice: 'ባለብዙ ደረጃ ማረጋገጫ ተዘግቷል። ለመቀጠል እንደገና ይግቡ።',
    passwordChangedNotice: 'የይለፍ ቃልዎ ተቀይሯል። በአዲሱ የይለፍ ቃልዎ እንደገና ይግቡ።',
    verifyEmailNotice: 'ከመግባትዎ በፊት ኢሜይልዎን ያረጋግጡ። መልዕክቱን ካላገኙት እንደገና ይላኩት።',
    verificationPrompt: 'የማረጋገጫ መልዕክት ይፈልጋሉ?',
    accountEmailLabel: 'የመለያ ኢሜይል',
    resendVerification: 'ማረጋገጫውን እንደገና ላክ',
    loginErrorTitle: 'መግባት ሊቀጥል አልቻለም',
    loginIncompleteError: 'መግባት ሊጠናቀቅ አልቻለም። እንደገና ይሞክሩ።',
    loginCredentialsError: 'የኢሜይል አድራሻው ወይም የይለፍ ቃሉ ተቀባይነት አላገኘም። ሁለቱንም ያረጋግጡና እንደገና ይሞክሩ።',
    loginServerError: 'እንደገና ለመግባት ይሞክሩ። ችግሩ ከቀጠለ ድጋፍን ያነጋግሩ።',
    loginRequestError: 'መግባት ሊጠናቀቅ አልቻለም። እንደገና ይሞክሩ።',
    tooManyLoginAttempts: 'ብዙ የመግባት ሙከራዎች ተደርገዋል። ትንሽ ቆይተው እንደገና ይሞክሩ።',
    validEmailError: 'ትክክለኛ የኢሜይል አድራሻ ያስገቡ።',
    minimumPasswordError: 'ቢያንስ 6 ፊደላትን ይጠቀሙ።',
    maximumPasswordError: 'ከ72 ባይት በላይ አይጠቀሙ።',
    mfaTitle: 'እርስዎ መሆንዎን ያረጋግጡ',
    mfaDescription: 'ከማረጋገጫ መተግበሪያዎ ኮድ ያስገቡ ወይም አንድ የመልሶ ማግኛ ኮድ ይጠቀሙ።',
    sixDigitCodeLabel: '6 አሃዝ ያለው ኮድ',
    recoveryCodeLabel: 'የመልሶ ማግኛ ኮድ',
    checkingCode: 'ኮዱን በማረጋገጥ ላይ…',
    verifyAndSignIn: 'አረጋግጥና ግባ',
    useRecoveryCode: 'የመልሶ ማግኛ ኮድ ይጠቀሙ',
    useAuthenticatorCode: 'የማረጋገጫ ኮድ ይጠቀሙ',
    returnToSignIn: 'ወደ መግቢያ ተመለስ',
    invalidMfaCode: 'ከማረጋገጫ መተግበሪያዎ የ6 አሃዝ ኮድ ያስገቡ።',
    invalidRecoveryCode: 'ከ1 እስከ 128 ፊደላት ያለው የመልሶ ማግኛ ኮድ ያስገቡ።',
    tooManyMfaAttempts: 'ብዙ የማረጋገጫ ሙከራዎች ተደርገዋል። ቆይተው እንደገና ይሞክሩ።',
    invalidMfaChallenge: 'ኮዱ ተቀባይነት አላገኘም ወይም የማረጋገጫ ጊዜው አልፏል። አዲስ ኮድ ለማግኘት መግባትን እንደገና ይጀምሩ።',
  },
  om: {
    metaTitle: 'Seeni | RelayVault',
    metaDescription: 'Qajeelfamoota dhuunfaa fi mirkaneessuu yeroo murtaa’e argachuuf RelayVault seeni.',
    registerMetaTitle: 'Herrega uumi | RelayVault',
    registerMetaDescription: 'Qajeelfamoota dhuunfaa fi mirkaneessuu yeroo murtaa’e qopheessuuf herrega RelayVault uumi.',
    forgotMetaTitle: 'Jecha iccitii haaromsi | RelayVault',
    forgotMetaDescription: 'Jecha iccitii RelayVault kee haaromsuuf hidhaa nageenya qabu gaafadhu.',
    heroDescription: 'RelayVault hidhaawwan banuu adda ta’an namoota ati amantuuf erga. Qajeelfamoota kee hidhaawwan meeqa akka mul’isan ati filatta.',
    heroStepOne: 'Qajeelfamoota kee barreessi',
    heroStepTwo: 'Eenyu akka fudhatu filadhu',
    heroTagline: 'Yeroon isaa daangeffame. Al tokko banama. Of eeggannoodhaan qoodame.',
    home: 'Fuula jalqabaa',
    loginTitle: 'Baga deebi’e',
    loginDescription: 'Qajeelfamoota qopheessite ilaaluuf seeni.',
    registerTitle: 'Herrega kee uumi',
    registerDescription: 'Namoota ati amantuuf qajeelfamoota dhuunfaa qopheessi.',
    forgotTitle: 'Jecha iccitii kee haaromsi',
    forgotDescription: 'Teessoon kun herrega waliin yoo walsimu, hidhaa haaromsaa siif ergina.',
    sendResetLink: 'Hidhaa haaromsaa ergi',
    sendingResetRequest: 'Gaaffii ergaa jira…',
    resetLinkSentNotice: 'Herregni yoo jiraate, hidhaan haaromsaa ergameera.',
    forgotErrorTitle: 'Gaaffiin hidhaa haaromsaa hin xumuramne',
    forgotRequestError: 'Hidhaa haaromsaa erguu hin dandeenye. Teessoo imeelii mirkaneessiitii irra deebi’ii yaali.',
    forgotServerError: 'Hidhaa haaromsaa irra deebi’ii gaafadhu. Rakkoon yoo itti fufe deeggarsa qunnami.',
    tooManyResetRequests: 'Gaaffii haaromsaa baay’een taasifame. Xiqqoo eegiitii irra deebi’ii yaali.',
    nameOptionalLabel: 'Maqaa (dirqama miti)',
    nameOptionalHint: 'Dirqama miti. Herrega kee keessatti mul’ata.',
    passwordHint: 'Arfii yoo xiqqaate 6; baayitii UTF-8 hanga 72.',
    creatingAccount: 'Herrega uumaa jira…',
    registrationAgreementStart: 'Herrega uumuun kee,',
    registrationAgreementMiddle: 'waliin walii galtee; akkasumas',
    registrationAgreementEnd: ' fudhatteetta.',
    alreadyHaveAccount: 'Herrega duraan qabdaa?',
    accountReadyNotice: 'Herregni kee qophaa’eera. Osoo hin seenin dura hidhaa mirkaneessaa argachuuf imeelii kee ilaali.',
    verificationResentNotice: 'Herregni yoo jiraatee fi imeeliin isaa hin mirkanoofne, ergaan mirkaneessaa ergameera.',
    verificationErrorTitle: 'Ergaa mirkaneessaa erguu hin dandeenye',
    verificationRequestError: 'Ergaa mirkaneessaa erguu hin dandeenye. Teessoo imeelii mirkaneessiitii irra deebi’ii yaali.',
    verificationServerError: 'Ergaa mirkaneessaa irra deebi’ii erguuf yaali. Rakkoon yoo itti fufe deeggarsa qunnami.',
    registrationErrorTitle: 'Herrega uumuu hin dandeenye',
    registrationRequestError: 'Herrega uumuu hin dandeenye. Odeeffannoo kee mirkaneessiitii irra deebi’ii yaali.',
    registrationServerError: 'Herrega kee irra deebi’ii uumuuf yaali. Rakkoon yoo itti fufe deeggarsa qunnami.',
    accountExistsError: 'Herregni imeelii kanaan duraan jira. Seeni ykn imeelii biraa fayyadami.',
    nameTooLongError: 'Maqaan arfii 80 caaluu hin qabu.',
    continueWithGoogle: 'Google’n itti fufi',
    orUseEmail: 'yookaan imeelii kee fayyadami',
    emailLabel: 'Imeelii',
    passwordLabel: 'Jecha iccitii',
    forgotPassword: 'Jecha iccitii irraanfatte?',
    signingIn: 'Seenaa jira…',
    newToRelayVault: 'RelayVault keessatti haaraa?',
    mfaDisabledNotice: 'Mirkaneessuun sadarkaa hedduu dhaabbateera. Itti fufuuf irra deebi’ii seeni.',
    passwordChangedNotice: 'Jechi iccitii kee jijjiirameera. Jecha iccitii haaraa keetiin irra deebi’ii seeni.',
    verifyEmailNotice: 'Seenuu dura imeelii kee mirkaneessi. Ergaa yoo hin arganne irra deebi’ii ergi.',
    verificationPrompt: 'Ergaa mirkaneessaa barbaaddaa?',
    accountEmailLabel: 'Imeelii herregaa',
    resendVerification: 'Mirkaneessa irra deebi’ii ergi',
    loginErrorTitle: 'Seenuun itti fufuu hin dandeenye',
    loginIncompleteError: 'Seenuun hin xumuramne. Irra deebi’ii yaali.',
    loginCredentialsError: 'Imeeliin ykn jechi iccitii hin fudhatamne. Lamaan isaanii mirkaneessiitii irra deebi’ii yaali.',
    loginServerError: 'Irra deebi’ii seenuuf yaali. Rakkoon yoo itti fufe deeggarsa qunnami.',
    loginRequestError: 'Seenuun hin xumuramne. Irra deebi’ii yaali.',
    tooManyLoginAttempts: 'Yaaliin seenuu baay’een taasifame. Xiqqoo eegiitii irra deebi’ii yaali.',
    validEmailError: 'Teessoo imeelii sirrii galchi.',
    minimumPasswordError: 'Arfiiwwan yoo xiqqaate 6 fayyadami.',
    maximumPasswordError: 'Baayitii 72 caalaa hin fayyadamin.',
    mfaTitle: 'Ati ta’uu kee mirkaneessi',
    mfaDescription: 'Aplikeeshinii mirkaneessaa kee irraa koodii galchi ykn koodii deebisanii argachuu tokko fayyadami.',
    sixDigitCodeLabel: 'Koodii lakkoofsa 6 qabu',
    recoveryCodeLabel: 'Koodii deebisanii argachuu',
    checkingCode: 'Koodii mirkaneessaa jira…',
    verifyAndSignIn: 'Mirkaneessiitii seeni',
    useRecoveryCode: 'Koodii deebisanii argachuu fayyadami',
    useAuthenticatorCode: 'Koodii aplikeeshinii mirkaneessaa fayyadami',
    returnToSignIn: 'Gara seensaatti deebi’i',
    invalidMfaCode: 'Aplikeeshinii mirkaneessaa kee irraa koodii lakkoofsa 6 qabu galchi.',
    invalidRecoveryCode: 'Koodii deebisanii argachuu arfii 1 hanga 128 qabu galchi.',
    tooManyMfaAttempts: 'Mirkaneessuuf yaalii baay’een taasifame. Booda irra deebi’ii yaali.',
    invalidMfaChallenge: 'Koodiin hin fudhatamne ykn mirkaneessuun kun yeroo isaa darbeera. Koodii haaraa argachuuf seensa irra deebi’ii jalqabi.',
  },
  ti: {
    metaTitle: 'እቶ | RelayVault',
    metaDescription: 'ብሕታዊ መምርሒታትካን ብመደብ ዝግበሩ ምርግጋጻትን ንምርካብ ናብ RelayVault እቶ።',
    registerMetaTitle: 'ኣካውንት ፍጠር | RelayVault',
    registerMetaDescription: 'ብሕታዊ መምርሒታትን ብመደብ ዝግበሩ ምርግጋጻትን ንምድላው ናይ RelayVault ኣካውንት ፍጠር።',
    forgotMetaTitle: 'ቃል ምስጢር ቀይር | RelayVault',
    forgotMetaDescription: 'ቃል ምስጢር RelayVault ንምቕያር ውሑስ ሊንክ ሕተት።',
    heroDescription: 'RelayVault ፍሉያት መኽፈቲ ሊንክታት ናብ እትኣምኖም ሰባት ይልእኽ። መን ነቶም መምርሒታትካ ክርኢ ከም ዝኽእል ንስኻ ትመርጽ።',
    heroStepOne: 'መምርሒታትካ ጽሓፍ',
    heroStepTwo: 'መን ከም ዝቕበሎም ምረጽ',
    heroTagline: 'ግዜኡ ዝተወሰነ። ሓንሳብ ይኽፈት። ብጥንቃቐ ይካፈል።',
    home: 'መበገሲ ገጽ',
    loginTitle: 'እንቋዕ ብደሓን ተመለስኩም',
    loginDescription: 'ዘዳለውካዮም መምርሒታት ንምርኣይ እቶ።',
    registerTitle: 'ኣካውንትካ ፍጠር',
    registerDescription: 'ንእትኣምኖም ሰባት ብሕታዊ መምርሒታት ኣዳሉ።',
    forgotTitle: 'ቃል ምስጢርካ ቀይር',
    forgotDescription: 'እቲ ኣድራሻ ምስ ኣካውንት እንተተሰማሚዑ፣ ናይ ምቕያር ሊንክ ክንልእኽ ኢና።',
    sendResetLink: 'ናይ ምቕያር ሊንክ ለኣኽ',
    sendingResetRequest: 'ሕቶ ይለኣኽ ኣሎ…',
    resetLinkSentNotice: 'እቲ ኣካውንት እንተሃልዩ፣ ናይ ምቕያር ሊንክ ተላኢኹ።',
    forgotErrorTitle: 'ሕቶ ናይ ምቕያር ሊንክ ኣይተዛዘመን',
    forgotRequestError: 'ናይ ምቕያር ሊንክ ምልኣኽ ኣይተኻእለን። ኢመይልካ ኣረጋግጽን ዳግማይ ፈትንን።',
    forgotServerError: 'ናይ ምቕያር ሊንክ ዳግማይ ንምሕታት ፈትን። እቲ ጸገም እንተ ቀጺሉ ንደገፍ ርኸብ።',
    tooManyResetRequests: 'ብዙሓት ሕቶታት ናይ ምቕያር ተገይሮም። ቁሩብ ጸኒሕካ ዳግማይ ፈትን።',
    nameOptionalLabel: 'ስም (ኣማራጺ)',
    nameOptionalHint: 'ኣማራጺ እዩ። ኣብ ኣካውንትካ ይርአ።',
    passwordHint: 'እንተ ወሓደ 6 ፊደላት፤ ክሳብ 72 UTF-8 ባይት።',
    creatingAccount: 'ኣካውንት ይፍጠር ኣሎ…',
    registrationAgreementStart: 'ኣካውንት ብምፍጣርካ፣ ኣብ',
    registrationAgreementMiddle: 'ትሰማማዕ፣ ከምኡውን',
    registrationAgreementEnd: ' ትቕበል።',
    alreadyHaveAccount: 'ኣካውንት ኣለካ ድዩ?',
    accountReadyNotice: 'ኣካውንትካ ተዳልዩ። ናይ ምርግጋጽ ሊንክ ንምርካብ ኢመይልካ ርአ።',
    verificationResentNotice: 'እቲ ኣካውንት እንተሃልዩን ኢመይሉ እንተዘይተረጋጊጹን፣ ናይ ምርግጋጽ መልእኽቲ ተላኢኹ።',
    verificationErrorTitle: 'ናይ ምርግጋጽ መልእኽቲ ምልኣኽ ኣይተኻእለን',
    verificationRequestError: 'ናይ ምርግጋጽ መልእኽቲ ምልኣኽ ኣይተኻእለን። ኢመይልካ ኣረጋግጽን ዳግማይ ፈትንን።',
    verificationServerError: 'ናይ ምርግጋጽ መልእኽቲ ዳግማይ ንምልኣኽ ፈትን። እቲ ጸገም እንተ ቀጺሉ ንደገፍ ርኸብ።',
    registrationErrorTitle: 'ኣካውንት ምፍጣር ኣይተኻእለን',
    registrationRequestError: 'ኣካውንት ምፍጣር ኣይተኻእለን። ዝኣተኻዮ ሓበሬታ ኣረጋግጽን ዳግማይ ፈትንን።',
    registrationServerError: 'ኣካውንትካ ዳግማይ ንምፍጣር ፈትን። እቲ ጸገም እንተ ቀጺሉ ንደገፍ ርኸብ።',
    accountExistsError: 'ብእዚ ኢመይል ኣካውንት ኣሎ። እቶ ወይ ካልእ ኢመይል ተጠቐም።',
    nameTooLongError: 'ስም ካብ 80 ፊደላት ኣይብዛሕ።',
    continueWithGoogle: 'ብGoogle ቀጽል',
    orUseEmail: 'ወይ ኢመይልካ ተጠቐም',
    emailLabel: 'ኢመይል',
    passwordLabel: 'ቃል ምስጢር',
    forgotPassword: 'ቃል ምስጢርካ ረሲዕካ?',
    signingIn: 'ይኣቱ ኣሎ…',
    newToRelayVault: 'ኣብ RelayVault ሓድሽ ዲኻ?',
    mfaDisabledNotice: 'ብዙሕ ደረጃ ምርግጋጽ ተጠፊኡ። ንምቕጻል ዳግማይ እቶ።',
    passwordChangedNotice: 'ቃል ምስጢርካ ተቐይሩ። ብሓድሽ ቃል ምስጢርካ ዳግማይ እቶ።',
    verifyEmailNotice: 'ቅድሚ ምእታውካ ኢመይልካ ኣረጋግጽ። እቲ መልእኽቲ እንተ ዘይረኺብካዮ ዳግማይ ለኣኮ።',
    verificationPrompt: 'መልእኽቲ ምርግጋጽ የድልየካ ድዩ?',
    accountEmailLabel: 'ኢመይል ኣካውንት',
    resendVerification: 'ምርግጋጽ ዳግማይ ለኣኽ',
    loginErrorTitle: 'ምእታው ክቕጽል ኣይከኣለን',
    loginIncompleteError: 'ምእታው ኣይተዛዘመን። ዳግማይ ፈትን።',
    loginCredentialsError: 'ኢመይል ወይ ቃል ምስጢር ኣይተቐበለን። ክልቲኦም ኣረጋግጽን ዳግማይ ፈትንን።',
    loginServerError: 'ዳግማይ ንምእታው ፈትን። እቲ ጸገም እንተ ቀጺሉ ንደገፍ ርኸብ።',
    loginRequestError: 'ምእታው ኣይተዛዘመን። ዳግማይ ፈትን።',
    tooManyLoginAttempts: 'ብዙሓት ፈተነታት ምእታው ተገይሮም። ቁሩብ ጸኒሕካ ዳግማይ ፈትን።',
    validEmailError: 'ቅኑዕ ኣድራሻ ኢመይል ኣእቱ።',
    minimumPasswordError: 'እንተ ወሓደ 6 ፊደላት ተጠቐም።',
    maximumPasswordError: 'ካብ 72 ባይት ኣይትብዛሕ።',
    mfaTitle: 'ንስኻ ምዃንካ ኣረጋግጽ',
    mfaDescription: 'ካብ መተግበሪ መረጋገጺኻ ኮድ ኣእቱ ወይ ሓደ ኮድ መልሶ ምርካብ ተጠቐም።',
    sixDigitCodeLabel: '6 ኣሃዝ ዘለዎ ኮድ',
    recoveryCodeLabel: 'ኮድ መልሶ ምርካብ',
    checkingCode: 'ኮድ ይረጋገጽ ኣሎ…',
    verifyAndSignIn: 'ኣረጋግጽን እቶን',
    useRecoveryCode: 'ኮድ መልሶ ምርካብ ተጠቐም',
    useAuthenticatorCode: 'ኮድ መረጋገጺ ተጠቐም',
    returnToSignIn: 'ናብ ምእታው ተመለስ',
    invalidMfaCode: 'ካብ መተግበሪ መረጋገጺኻ 6 ኣሃዝ ዘለዎ ኮድ ኣእቱ።',
    invalidRecoveryCode: 'ካብ 1 ክሳብ 128 ፊደላት ዘለዎ ኮድ መልሶ ምርካብ ኣእቱ።',
    tooManyMfaAttempts: 'ብዙሓት ፈተነታት ምርግጋጽ ተገይሮም። ጸኒሕካ ዳግማይ ፈትን።',
    invalidMfaChallenge: 'እቲ ኮድ ኣይተቐበለን ወይ እዚ ምርግጋጽ ግዜኡ ወዲኡ። ሓድሽ ኮድ ንምርካብ ምእታው ዳግማይ ጀምር።',
  },
};
