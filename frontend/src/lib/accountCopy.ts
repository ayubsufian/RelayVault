import type { LanguageCode } from './i18n';

export type AccountCopy = {
  title: string;
  description: string;
  recoveryCodesTitle: string;
  recoveryCodesDescription: string;
  newRecoveryCodesLabel: string;
  saveCodesNow: string;
  saveCodesPrivately: string;
  continueToSignIn: string;
  profile: string;
  profilePicture: string;
  photoRequirements: string;
  choosePhoto: string;
  chooseProfilePicture: string;
  uploading: string;
  savePhoto: string;
  cancel: string;
  removing: string;
  removePhoto: string;
  photoRemoveError: string;
  photoRejected: string;
  photoUploadError: string;
  photoTooLarge: string;
  photoRemoveFailed: string;
  photoProcessingFailed: string;
  photoInvalidFallback: string;
  pictureUpdated: string;
  pictureRemoved: string;
  displayName: string;
  displayNameHint: string;
  displayNameSaveError: string;
  saving: string;
  saveDisplayName: string;
  displayNameUpdated: string;
  emailAddress: string;
  currentEmail: string;
  emailHelp: string;
  emailStatusError: string;
  tryAgain: string;
  checkingEmail: string;
  recentSignInRequired: string;
  emailReauthHelp: string;
  signInAgain: string;
  emailChangeError: string;
  confirmationPending: string;
  pendingEmailHelp: string;
  canceling: string;
  cancelEmailRequest: string;
  newEmailAddress: string;
  sending: string;
  sendConfirmationLink: string;
  invalidEmail: string;
  sameEmail: string;
  emailChangeCanceled: string;
  emailAlreadyUsed: string;
  emailChangePending: string;
  emailLinkInvalid: string;
  sessions: string;
  sessionsHelp: string;
  sessionsError: string;
  signOutAllSessions: string;
  signOutAllQuestion: string;
  signOutAllHelp: string;
  connectedAccounts: string;
  connectedAccountsHelp: string;
  googleConnected: string;
  googleLinkError: string;
  connectingGoogle: string;
  connectGoogle: string;
  googleLinkedElsewhere: string;
  googleGenericError: string;
  googleSetupError: string;
  changePassword: string;
  passwordHelp: string;
  passwordError: string;
  incorrectCurrentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
  passwordMismatch: string;
  saveChanges: string;
  mfa: string;
  mfaHelp: string;
  mfaSecurityHelp: string;
  mfaError: string;
  mfaRecentSignInHelp: string;
  signOutAndSignIn: string;
  signingOut: string;
  setUpAuthenticator: string;
  verifyCurrentPassword: string;
  verifyPassword: string;
  verifyLinkedGoogle: string;
  openingGoogle: string;
  verifyWithGoogle: string;
  setupQrAlt: string;
  scanSetupQr: string;
  checking: string;
  confirmSetup: string;
  replaceAuthenticator: string;
  replaceAuthenticatorHelp: string;
  currentCode: string;
  nextCodeHint: string;
  startReplacement: string;
  replacementQrAlt: string;
  setupExpires: string;
  newAuthenticatorCode: string;
  confirmReplacement: string;
  authenticatorReplaced: string;
  turnOffMfa: string;
  turnOffMfaHelp: string;
  passwordForPasswordSignIn: string;
  turnOffMfaQuestion: string;
  turnOffMfaConfirm: string;
  turnOffMfaDialog: string;
  recoveryCodes: string;
  recoveryCodesHelp: string;
  verificationMethod: string;
  authenticatorCode: string;
  recoveryCode: string;
  sixDigitAuthenticatorCode: string;
  generatingCodes: string;
  generateRecoveryCodes: string;
  signOutAllDialog: string;
  tryAgainShortly: string;
  tooManyRequests: string;
  serverError: string;
};

export const accountCopy: Record<LanguageCode, AccountCopy> = {
  en: {
    title: 'Account and access',
    description: 'Manage your sign-in details and multi-factor authentication.',
    recoveryCodesTitle: 'Recovery codes',
    recoveryCodesDescription: 'Your MFA settings have changed. Sign in again after saving this set.',
    newRecoveryCodesLabel: 'New recovery codes',
    saveCodesNow: 'Save these codes now',
    saveCodesPrivately: 'Store them somewhere private. RelayVault won’t show them again.',
    continueToSignIn: 'Continue to sign in',
    profile: 'Profile',
    profilePicture: 'Profile picture',
    photoRequirements: 'JPEG, PNG, or WebP, up to 5 MB. Images are cropped square.',
    choosePhoto: 'Choose photo',
    chooseProfilePicture: 'Choose a profile picture',
    uploading: 'Uploading…',
    savePhoto: 'Save photo',
    cancel: 'Cancel',
    removing: 'Removing…',
    removePhoto: 'Remove photo',
    photoRemoveError: 'Could not remove photo',
    photoRejected: 'Photo not accepted',
    photoUploadError: 'Could not upload photo',
    photoTooLarge: 'This photo exceeds the 5 MB limit. Choose a smaller image and try again.',
    photoRemoveFailed: 'RelayVault could not remove the photo. Try again shortly.',
    photoProcessingFailed: 'RelayVault could not process this photo. Choose a JPEG, PNG, or WebP image that is 5 MB or smaller and try again.',
    photoInvalidFallback: 'Choose a JPEG, PNG, or WebP image that is 5 MB or smaller.',
    pictureUpdated: 'Profile picture updated.',
    pictureRemoved: 'Profile picture removed.',
    displayName: 'Display name',
    displayNameHint: 'Shown in your RelayVault account.',
    displayNameSaveError: 'Display name could not be saved',
    saving: 'Saving…',
    saveDisplayName: 'Save display name',
    displayNameUpdated: 'Display name updated.',
    emailAddress: 'Email address',
    currentEmail: 'Current email:',
    emailHelp: 'Changing your email requires a recent sign-in. Your new address becomes your RelayVault sign-in email after you confirm it. We’ll notify your current address after the change; linked Google sign-in stays connected.',
    emailStatusError: 'Email change status could not be loaded',
    tryAgain: 'Try again',
    checkingEmail: 'Checking for a pending email change…',
    recentSignInRequired: 'Recent sign-in required',
    emailReauthHelp: 'Sign in to this same RelayVault account. We’ll return here with the address filled in; select “Send confirmation link” to continue.',
    signInAgain: 'Sign in again',
    emailChangeError: 'Email address could not be changed',
    confirmationPending: 'Confirmation pending',
    pendingEmailHelp: 'Check {email} for the confirmation link. It expires in 30 minutes.',
    canceling: 'Canceling…',
    cancelEmailRequest: 'Cancel request',
    newEmailAddress: 'New email address',
    sending: 'Sending…',
    sendConfirmationLink: 'Send confirmation link',
    invalidEmail: 'Enter a valid email address.',
    sameEmail: 'That is already your current email address.',
    emailChangeCanceled: 'The pending email change was canceled.',
    emailAlreadyUsed: 'That email address is already in use by another RelayVault account.',
    emailChangePending: 'Confirm or cancel the email change already in progress before starting another.',
    emailLinkInvalid: 'This email change link is invalid, expired, or already used. Request a new link from your account settings.',
    sessions: 'Sessions',
    sessionsHelp: 'Sign out from every device where this account is active, including this one.',
    sessionsError: 'Sessions could not be closed',
    signOutAllSessions: 'Sign out all sessions',
    signOutAllQuestion: 'Sign out all sessions?',
    signOutAllHelp: 'This will end every active session for your account. You will need to sign in again on this device.',
    connectedAccounts: 'Connected accounts',
    connectedAccountsHelp: 'Connect Google so you can use it as an additional sign-in method. RelayVault will not create a second account for the same email.',
    googleConnected: 'Google is connected to this account.',
    googleLinkError: 'Google could not be connected',
    connectingGoogle: 'Connecting to Google…',
    connectGoogle: 'Connect Google',
    googleLinkedElsewhere: 'That Google account is linked to another RelayVault account.',
    googleGenericError: 'Google could not be connected. Try again.',
    googleSetupError: 'Google verification could not be completed. Try again.',
    changePassword: 'Change password',
    passwordHelp: 'Changing your password signs out every active session. Sign in again afterward.',
    passwordError: 'Password could not be changed',
    incorrectCurrentPassword: 'Check your current password. If your session is no longer current, sign in again.',
    newPassword: 'New password',
    confirmNewPassword: 'Confirm new password',
    passwordMismatch: 'The new passwords do not match.',
    saveChanges: 'Save changes',
    mfa: 'Multi-factor authentication (MFA)',
    mfaHelp: 'After signing in with your password or linked Google account, enter a code from your authenticator app. If you can’t access the app, use a recovery code.',
    mfaSecurityHelp: 'For your security, you may need to sign in again before changing MFA settings.',
    mfaError: 'Could not complete this action',
    mfaRecentSignInHelp: 'For your security, sign in to RelayVault again before continuing. Then return to Account and try again.',
    signOutAndSignIn: 'Sign out and sign in again',
    signingOut: 'Signing out…',
    setUpAuthenticator: 'Set up an authenticator app',
    verifyCurrentPassword: 'Enter your current password to verify your identity.',
    verifyPassword: 'Verify password',
    verifyLinkedGoogle: 'Verify with the Google account linked to RelayVault.',
    openingGoogle: 'Opening Google…',
    verifyWithGoogle: 'Verify with Google',
    setupQrAlt: 'Authenticator setup QR code',
    scanSetupQr: 'Scan this code with your authenticator app, then enter the 6-digit code it shows.',
    checking: 'Checking…',
    confirmSetup: 'Confirm setup',
    replaceAuthenticator: 'Replace your authenticator app',
    replaceAuthenticatorHelp: 'Enter a fresh code from your current authenticator app, then scan the new QR code and confirm it before it expires.',
    currentCode: 'Current 6-digit code',
    nextCodeHint: 'If you just used a code to sign in, wait for the next one.',
    startReplacement: 'Start replacement',
    replacementQrAlt: 'Replacement authenticator QR code',
    setupExpires: 'This setup expires in about {minutes} minutes.',
    newAuthenticatorCode: 'Code from the new authenticator',
    confirmReplacement: 'Confirm replacement',
    authenticatorReplaced: 'Authenticator replaced. Use the new authenticator for your next sign-in.',
    turnOffMfa: 'Turn off MFA',
    turnOffMfaHelp: 'Turning off MFA removes the authenticator requirement and signs you out on all devices. Password sign-ins also require your current password; Google sign-ins require only the authenticator code.',
    passwordForPasswordSignIn: 'Current password (for password sign-in)',
    turnOffMfaQuestion: 'Turn off MFA?',
    turnOffMfaConfirm: 'Turn off MFA',
    turnOffMfaDialog: 'This will end all active sessions, including this one. You’ll need to sign in again.',
    recoveryCodes: 'Recovery codes',
    recoveryCodesHelp: 'Each code works once. Generating a new set invalidates all current codes and signs you out on all devices. Verify with an authenticator code or an unused recovery code.',
    verificationMethod: 'Verification method',
    authenticatorCode: 'Authenticator code',
    recoveryCode: 'Recovery code',
    sixDigitAuthenticatorCode: '6-digit authenticator code',
    generatingCodes: 'Generating codes…',
    generateRecoveryCodes: 'Generate new recovery codes',
    signOutAllDialog: 'This will end every active session for your account. You will need to sign in again on this device.',
    tryAgainShortly: 'Try again shortly.',
    tooManyRequests: 'There have been too many attempts. Wait a little, then try again.',
    serverError: 'RelayVault could not complete that request. Try again shortly.',
  },
  am: {
    title: 'መለያ እና መዳረሻ',
    description: 'የመግቢያ መረጃዎን እና ባለብዙ ደረጃ ማረጋገጫን ያስተዳድሩ።',
    recoveryCodesTitle: 'የመመለሻ ኮዶች', recoveryCodesDescription: 'የMFA ቅንብሮችዎ ተቀይረዋል። ኮዶቹን ካስቀመጡ በኋላ እንደገና ይግቡ።',
    newRecoveryCodesLabel: 'አዲስ የመመለሻ ኮዶች', saveCodesNow: 'እነዚህን ኮዶች አሁን ያስቀምጡ', saveCodesPrivately: 'በግል ቦታ ያስቀምጧቸው። RelayVault እንደገና አያሳይዎትም።', continueToSignIn: 'ወደ መግቢያ ይቀጥሉ',
    profile: 'መገለጫ', profilePicture: 'የመገለጫ ፎቶ', photoRequirements: 'JPEG፣ PNG ወይም WebP፣ እስከ 5 ሜባ። ፎቶዎቹ ካሬ ሆነው ይቆረጣሉ።',
    choosePhoto: 'ፎቶ ይምረጡ', chooseProfilePicture: 'የመገለጫ ፎቶ ይምረጡ', uploading: 'በመስቀል ላይ…', savePhoto: 'ፎቶውን ያስቀምጡ', cancel: 'ይቅር', removing: 'በማስወገድ ላይ…', removePhoto: 'ፎቶውን ያስወግዱ',
    photoRemoveError: 'ፎቶውን ማስወገድ አልተቻለም', photoRejected: 'ፎቶው አልተቀበለም', photoUploadError: 'ፎቶውን መስቀል አልተቻለም',
    photoTooLarge: 'ይህ ፎቶ ከ5 ሜባ ገደብ በላይ ነው። አነስ ያለ ፎቶ ይምረጡና እንደገና ይሞክሩ።',
    photoRemoveFailed: 'RelayVault ፎቶውን ማስወገድ አልቻለም። ከጥቂት ጊዜ በኋላ ይሞክሩ።',
    photoProcessingFailed: 'RelayVault ፎቶውን ማስኬድ አልቻለም። 5 ሜባ ወይም ከዚያ በታች የሆነ JPEG፣ PNG ወይም WebP ይምረጡና ይሞክሩ።',
    photoInvalidFallback: '5 ሜባ ወይም ከዚያ በታች የሆነ JPEG፣ PNG ወይም WebP ይምረጡ።', pictureUpdated: 'የመገለጫ ፎቶው ተዘምኗል።', pictureRemoved: 'የመገለጫ ፎቶው ተወግዷል።',
    displayName: 'የሚታይ ስም', displayNameHint: 'በRelayVault መለያዎ ውስጥ ይታያል።', displayNameSaveError: 'የሚታየውን ስም ማስቀመጥ አልተቻለም', saving: 'በማስቀመጥ ላይ…', saveDisplayName: 'የሚታየውን ስም ያስቀምጡ', displayNameUpdated: 'የሚታየው ስም ተዘምኗል።',
    emailAddress: 'የኢሜይል አድራሻ', currentEmail: 'የአሁኑ ኢሜይል፦', emailHelp: 'ኢሜይልዎን ለመቀየር በቅርቡ መግባት ያስፈልጋል። አዲሱን አድራሻ ካረጋገጡ በኋላ የRelayVault መግቢያ ኢሜይልዎ ይሆናል። ከተቀየረ በኋላ የአሁኑን አድራሻ እናሳውቃለን፤ የተገናኘው Google መግቢያ እንደተገናኘ ይቆያል።',
    emailStatusError: 'የኢሜይል ለውጡን ሁኔታ መጫን አልተቻለም', tryAgain: 'እንደገና ይሞክሩ', checkingEmail: 'በመጠባበቅ ላይ ያለ የኢሜይል ለውጥ በመፈተሽ ላይ…',
    recentSignInRequired: 'በቅርቡ መግባት ያስፈልጋል', emailReauthHelp: 'በዚሁ የRelayVault መለያ ይግቡ። አድራሻው ተሞልቶ ወደዚህ እንመልስዎታለን፤ ለመቀጠል “የማረጋገጫ አገናኝ ላክ” ይምረጡ።', signInAgain: 'እንደገና ይግቡ', emailChangeError: 'የኢሜይል አድራሻውን መቀየር አልተቻለም',
    confirmationPending: 'ማረጋገጫ በመጠባበቅ ላይ', pendingEmailHelp: 'የማረጋገጫ አገናኙን በ{email} ይፈልጉ። ከ30 ደቂቃ በኋላ ያበቃል።', canceling: 'በመሰረዝ ላይ…', cancelEmailRequest: 'ጥያቄውን ይሰርዙ', newEmailAddress: 'አዲስ የኢሜይል አድራሻ', sending: 'በመላክ ላይ…', sendConfirmationLink: 'የማረጋገጫ አገናኝ ላክ', invalidEmail: 'ትክክለኛ የኢሜይል አድራሻ ያስገቡ።', sameEmail: 'ይህ አሁን ያለዎት የኢሜይል አድራሻ ነው።', emailChangeCanceled: 'በመጠባበቅ ላይ የነበረው የኢሜይል ለውጥ ተሰርዟል።', emailAlreadyUsed: 'ይህ ኢሜይል በሌላ የRelayVault መለያ ላይ ተጠቅሟል።', emailChangePending: 'ሌላ ለመጀመር ከመሞከርዎ በፊት በሂደት ላይ ያለውን የኢሜይል ለውጥ ያረጋግጡ ወይም ይሰርዙ።', emailLinkInvalid: 'ይህ የኢሜይል ለውጥ አገናኝ ልክ አይደለም፣ ጊዜው አልፏል ወይም ተጠቅመውበታል። ከመለያ ቅንብሮችዎ አዲስ አገናኝ ይጠይቁ።',
    sessions: 'ክፍለ ጊዜዎች', sessionsHelp: 'ይህን ጨምሮ ይህ መለያ ንቁ ከሆነባቸው ሁሉም መሣሪያዎች ይውጡ።', sessionsError: 'ክፍለ ጊዜዎችን መዝጋት አልተቻለም', signOutAllSessions: 'ከሁሉም ክፍለ ጊዜዎች ይውጡ', signOutAllQuestion: 'ከሁሉም ክፍለ ጊዜዎች ይውጡ?', signOutAllHelp: 'ይህ ለመለያዎ ንቁ የሆኑ ክፍለ ጊዜዎችን ሁሉ ያቋርጣል። በዚህ መሣሪያ እንደገና መግባት ያስፈልግዎታል።',
    connectedAccounts: 'የተገናኙ መለያዎች', connectedAccountsHelp: 'Googleን እንደ ተጨማሪ የመግቢያ ዘዴ ለመጠቀም ያገናኙ። RelayVault ለአንድ ኢሜይል ሁለተኛ መለያ አይፈጥርም።', googleConnected: 'Google ከዚህ መለያ ጋር ተገናኝቷል።', googleLinkError: 'Googleን ማገናኘት አልተቻለም', connectingGoogle: 'ከGoogle ጋር በማገናኘት ላይ…', connectGoogle: 'Googleን ያገናኙ', googleLinkedElsewhere: 'ይህ Google መለያ ከሌላ የRelayVault መለያ ጋር ተገናኝቷል።', googleGenericError: 'Googleን ማገናኘት አልተቻለም። እንደገና ይሞክሩ።', googleSetupError: 'የGoogle ማረጋገጫን ማጠናቀቅ አልተቻለም። እንደገና ይሞክሩ።',
    changePassword: 'የይለፍ ቃል ይቀይሩ', passwordHelp: 'የይለፍ ቃልዎን መቀየር ንቁ የሆኑ ክፍለ ጊዜዎችን ሁሉ ያስወጣል። ከዚያ እንደገና ይግቡ።', passwordError: 'የይለፍ ቃሉን መቀየር አልተቻለም', incorrectCurrentPassword: 'የአሁኑን የይለፍ ቃል ያረጋግጡ። የመግቢያ ክፍለ ጊዜዎ ካረጀ እንደገና ይግቡ።', newPassword: 'አዲስ የይለፍ ቃል', confirmNewPassword: 'አዲሱን የይለፍ ቃል ያረጋግጡ', passwordMismatch: 'አዲሶቹ የይለፍ ቃሎች አይዛመዱም።', saveChanges: 'ለውጦችን ያስቀምጡ',
    mfa: 'ባለብዙ ደረጃ ማረጋገጫ (MFA)', mfaHelp: 'በይለፍ ቃልዎ ወይም በተገናኘው Google መለያ ከገቡ በኋላ፣ ከማረጋገጫ መተግበሪያዎ ኮድ ያስገቡ። መተግበሪያውን ማግኘት ካልቻሉ የመመለሻ ኮድ ይጠቀሙ።', mfaSecurityHelp: 'ለደህንነትዎ፣ የMFA ቅንብሮችን ከመቀየርዎ በፊት እንደገና መግባት ሊያስፈልግ ይችላል።', mfaError: 'ይህን እርምጃ ማጠናቀቅ አልተቻለም', mfaRecentSignInHelp: 'ለደህንነትዎ፣ ከመቀጠልዎ በፊት እንደገና ወደ RelayVault ይግቡ። ከዚያ ወደ መለያ ተመልሰው እንደገና ይሞክሩ።', signOutAndSignIn: 'ይውጡና እንደገና ይግቡ', signingOut: 'በመውጣት ላይ…',
    setUpAuthenticator: 'የማረጋገጫ መተግበሪያ ያዘጋጁ', verifyCurrentPassword: 'ማንነትዎን ለማረጋገጥ የአሁኑን የይለፍ ቃል ያስገቡ።', verifyPassword: 'የይለፍ ቃሉን ያረጋግጡ', verifyLinkedGoogle: 'ከRelayVault ጋር በተገናኘው Google መለያ ያረጋግጡ።', openingGoogle: 'Googleን በመክፈት ላይ…', verifyWithGoogle: 'በGoogle ያረጋግጡ', setupQrAlt: 'የማረጋገጫ ማዘጋጃ QR ኮድ', scanSetupQr: 'ይህን ኮድ በማረጋገጫ መተግበሪያዎ ይቃኙ፣ ከዚያ የሚያሳየውን ባለ6 አሃዝ ኮድ ያስገቡ።', checking: 'በመፈተሽ ላይ…', confirmSetup: 'ማዘጋጀቱን ያረጋግጡ',
    replaceAuthenticator: 'የማረጋገጫ መተግበሪያዎን ይተኩ', replaceAuthenticatorHelp: 'ከአሁኑ መተግበሪያ አዲስ ኮድ ያስገቡ፣ ከዚያ አዲሱን QR ኮድ ይቃኙና ጊዜው ከማለፉ በፊት ያረጋግጡ።', currentCode: 'የአሁኑ ባለ6 አሃዝ ኮድ', nextCodeHint: 'ለመግባት ኮድ አሁን ከተጠቀሙ፣ ቀጣዩን ይጠብቁ።', startReplacement: 'መተካት ይጀምሩ', replacementQrAlt: 'የመተኪያ ማረጋገጫ QR ኮድ', setupExpires: 'ይህ ቅንብር በግምት {minutes} ደቂቃ ውስጥ ያበቃል።', newAuthenticatorCode: 'ከአዲሱ ማረጋገጫ የተገኘ ኮድ', confirmReplacement: 'መተካቱን ያረጋግጡ', authenticatorReplaced: 'የማረጋገጫ መተግበሪያው ተተክቷል። በሚቀጥለው መግቢያ አዲሱን ይጠቀሙ።',
    turnOffMfa: 'MFAን ያጥፉ', turnOffMfaHelp: 'MFAን ማጥፋት የማረጋገጫ መስፈርቱን ያስወግዳል እና ከሁሉም መሣሪያዎች ያስወጣዎታል። በይለፍ ቃል ለመግባት የአሁኑ ይለፍ ቃል ያስፈልጋል፤ በGoogle ለመግባት የማረጋገጫ ኮዱ ብቻ ያስፈልጋል።', passwordForPasswordSignIn: 'የአሁኑ ይለፍ ቃል (በይለፍ ቃል ለመግባት)', turnOffMfaQuestion: 'MFAን ያጥፉ?', turnOffMfaConfirm: 'MFAን ያጥፉ', turnOffMfaDialog: 'ይህ እርምጃ ይህን ጨምሮ ሁሉንም ንቁ ክፍለ ጊዜዎች ያቋርጣል። እንደገና መግባት ያስፈልግዎታል።',
    recoveryCodes: 'የመመለሻ ኮዶች', recoveryCodesHelp: 'እያንዳንዱ ኮድ አንድ ጊዜ ብቻ ይሰራል። አዲስ ኮዶች ሲፈጠሩ ያሉት ሁሉ ይሰረዛሉ እና ከሁሉም መሣሪያዎች ይወጣሉ። በማረጋገጫ ኮድ ወይም ባልተጠቀሙበት የመመለሻ ኮድ ያረጋግጡ።', verificationMethod: 'የማረጋገጫ ዘዴ', authenticatorCode: 'የማረጋገጫ ኮድ', recoveryCode: 'የመመለሻ ኮድ', sixDigitAuthenticatorCode: 'ባለ6 አሃዝ የማረጋገጫ ኮድ', generatingCodes: 'ኮዶችን በመፍጠር ላይ…', generateRecoveryCodes: 'አዲስ የመመለሻ ኮዶችን ይፍጠሩ', signOutAllDialog: 'ይህ ለመለያዎ ንቁ የሆኑ ክፍለ ጊዜዎችን ሁሉ ያቋርጣል። በዚህ መሣሪያ እንደገና መግባት ያስፈልግዎታል።',
    tryAgainShortly: 'ከጥቂት ጊዜ በኋላ ይሞክሩ።', tooManyRequests: 'ብዙ ሙከራዎች ተደርገዋል። ጥቂት ጊዜ ይጠብቁና እንደገና ይሞክሩ።', serverError: 'RelayVault ጥያቄውን ማጠናቀቅ አልቻለም። ከጥቂት ጊዜ በኋላ ይሞክሩ።',
  },
  om: {
    title: 'Herregaa fi hayyama', description: 'Odeeffannoo seensaa fi mirkaneessa sadarkaa hedduu bulchi.',
    recoveryCodesTitle: 'Koodiiwwan deebisanii argachuu', recoveryCodesDescription: 'Qindaa’inni MFA kee jijjiirameera. Tuuta kana erga olkaa’atee booda irra deebi’ii seeni.', newRecoveryCodesLabel: 'Koodiiwwan deebisanii argachuu haaraa', saveCodesNow: 'Koodiiwwan kana amma olkaa’i', saveCodesPrivately: 'Bakka dhuunfaa ta’etti olkaa’i. RelayVault irra deebi’ee siif hin agarsiisu.', continueToSignIn: 'Gara seensaatti itti fufi',
    profile: 'Piroofaayilii', profilePicture: 'Suuraa piroofaayilii', photoRequirements: 'JPEG, PNG yookaan WebP, hanga 5 MB. Suuraan iskuweerii ta’ee murama.', choosePhoto: 'Suuraa filadhu', chooseProfilePicture: 'Suuraa piroofaayilii filadhu', uploading: 'Olfe’aa jira…', savePhoto: 'Suuraa olkaa’i', cancel: 'Dhiisi', removing: 'Haqaa jira…', removePhoto: 'Suuraa haqi',
    photoRemoveError: 'Suuraa haquun hin danda’amne', photoRejected: 'Suuraan hin fudhatamne', photoUploadError: 'Suuraa olfe’uun hin danda’amne', photoTooLarge: 'Suuraan kun daangaa 5 MB caala. Suuraa xiqqaa filadhuutii irra deebi’ii yaali.', photoRemoveFailed: 'RelayVault suuraa haquu hin dandeenye. Boodarra irra deebi’ii yaali.', photoProcessingFailed: 'RelayVault suuraa kana qindeessuu hin dandeenye. JPEG, PNG yookaan WebP hanga 5 MB filadhuutii irra deebi’ii yaali.', photoInvalidFallback: 'JPEG, PNG yookaan WebP hanga 5 MB filadhu.', pictureUpdated: 'Suuraan piroofaayilii haaromfameera.', pictureRemoved: 'Suuraan piroofaayilii haqameera.',
    displayName: 'Maqaa mul’atu', displayNameHint: 'Herrega RelayVault kee keessatti mul’ata.', displayNameSaveError: 'Maqaa mul’atu olkaa’uun hin danda’amne', saving: 'Olkaa’aa jira…', saveDisplayName: 'Maqaa mul’atu olkaa’i', displayNameUpdated: 'Maqaan mul’atu haaromfameera.',
    emailAddress: 'Teessoo imeelii', currentEmail: 'Imeelii ammaa:', emailHelp: 'Imeelii kee jijjiiruuf dhiheenya kana seenuun barbaachisa. Teessoon haaraan erga mirkanaa’ee booda imeelii seensa RelayVault kee ta’a. Erga jijjiiramee booda teessoo ammaa kee ni beeksifna; seensi Google walqabate akkuma jirutti tura.', emailStatusError: 'Haala jijjiirama imeelii fe’uun hin danda’amne', tryAgain: 'Irra deebi’ii yaali', checkingEmail: 'Jijjiirama imeelii eeggachaa jiru sakatta’aa jira…', recentSignInRequired: 'Dhiheenya kana seenuun barbaachisa', emailReauthHelp: 'Herrega RelayVault kanaan seeni. Teessoon guutamee asitti si deebifna; itti fufuuf “Hidhaa mirkaneessaa ergi” filadhu.', signInAgain: 'Irra deebi’ii seeni', emailChangeError: 'Teessoo imeelii jijjiiruun hin danda’amne', confirmationPending: 'Mirkaneessa eeggachaa jira', pendingEmailHelp: 'Hidhaa mirkaneessaa argachuuf {email} ilaali. Daqiiqaa 30 keessatti yeroon isaa xumurama.', canceling: 'Haqaa jira…', cancelEmailRequest: 'Gaaffii haqi', newEmailAddress: 'Teessoo imeelii haaraa', sending: 'Ergaa jira…', sendConfirmationLink: 'Hidhaa mirkaneessaa ergi', invalidEmail: 'Teessoo imeelii sirrii galchi.', sameEmail: 'Kun duraanuu teessoo imeelii kee ammaa dha.', emailChangeCanceled: 'Jijjiiramni imeelii eeggachaa ture haqameera.', emailAlreadyUsed: 'Teessoon imeelii kun herrega RelayVault biraatiin duraanuu fayyadamaa jira.', emailChangePending: 'Jijjiirama imeelii jalqabame mirkaneessi yookaan haqi; achiis kan biraa jalqabi.', emailLinkInvalid: 'Hidhaan jijjiirama imeelii kun sirrii miti, yeroon isaa darbeera yookaan duraan fayyadameera. Qindaa’ina herrega kee irraa hidhaa haaraa gaafadhu.',
    sessions: 'Seensaawwan', sessionsHelp: 'Meeshaalee herregni kun irratti hojii irra jiru hunda irraa ba’i; meeshaa kana dabalatee.', sessionsError: 'Seensaawwan cufuun hin danda’amne', signOutAllSessions: 'Seensaawwan hunda keessaa ba’i', signOutAllQuestion: 'Seensaawwan hunda keessaa ba’uu?', signOutAllHelp: 'Kun seensaawwan herrega kee irratti hojii irra jiran hunda xumura. Meeshaa kana irratti irra deebi’ii seenuu qabda.',
    connectedAccounts: 'Herrega walqabate', connectedAccountsHelp: 'Google akka mala seensa dabalataatti fayyadamuuf walqabsiisi. RelayVault imeelii tokkoof herrega lammaffaa hin uumu.', googleConnected: 'Google herrega kanaan walqabateera.', googleLinkError: 'Google walqabsiisuun hin danda’amne', connectingGoogle: 'Google walqabsiisaa jira…', connectGoogle: 'Google walqabsiisi', googleLinkedElsewhere: 'Herregni Google kun herrega RelayVault biraatiin walqabateera.', googleGenericError: 'Google walqabsiisuun hin danda’amne. Irra deebi’ii yaali.', googleSetupError: 'Mirkaneessa Google xumuruun hin danda’amne. Irra deebi’ii yaali.',
    changePassword: 'Jecha iccitii jijjiiri', passwordHelp: 'Jechoota iccitii jijjiiruun seensa hojii irra jiru hunda keessaa si baasa. Sana booda irra deebi’ii seeni.', passwordError: 'Jecha iccitii jijjiiruun hin danda’amne', incorrectCurrentPassword: 'Jecha iccitii ammaa kee mirkaneeffadhu. Yeroon seensa kee darbe taanaan irra deebi’ii seeni.', newPassword: 'Jecha iccitii haaraa', confirmNewPassword: 'Jecha iccitii haaraa mirkaneessi', passwordMismatch: 'Jechoonni iccitii haaraan wal hin siman.', saveChanges: 'Jijjiirama olkaa’i',
    mfa: 'Mirkaneessa sadarkaa hedduu (MFA)', mfaHelp: 'Jecha iccitii yookaan herrega Google walqabateen erga seentee booda, koodii appii mirkaneessaa kee irraa galchi. Appicha yoo argachuu dadhabde koodii deebisanii argachuu fayyadami.', mfaSecurityHelp: 'Nageenya keef, qindaa’ina MFA jijjiiruu dura irra deebi’ii seenuun si barbaachisuu danda’a.', mfaError: 'Gocha kana xumuruun hin danda’amne', mfaRecentSignInHelp: 'Nageenya keef, itti fufuu dura RelayVault irra deebi’ii seeni. Achiis gara Herregaatti deebi’ii irra deebi’ii yaali.', signOutAndSignIn: 'Ba’iitii irra deebi’ii seeni', signingOut: 'Baa’aa jira…', setUpAuthenticator: 'Appii mirkaneessaa qopheessi', verifyCurrentPassword: 'Een­yummaa kee mirkaneessuuf jecha iccitii ammaa galchi.', verifyPassword: 'Jecha iccitii mirkaneessi', verifyLinkedGoogle: 'Herrega Google RelayVault waliin walqabateen mirkaneessi.', openingGoogle: 'Google banuu irratti…', verifyWithGoogle: 'Googleen mirkaneessi', setupQrAlt: 'Koodii QR qophii appii mirkaneessaa', scanSetupQr: 'Koodii kana appii mirkaneessaa kee keessatti scan godhi, achiis koodii lakkoofsa 6 qabu galchi.', checking: 'Mirkaneessaa jira…', confirmSetup: 'Qophii mirkaneessi', replaceAuthenticator: 'Appii mirkaneessaa kee bakka buusi', replaceAuthenticatorHelp: 'Koodii haaraa appii mirkaneessaa ammaa kee irraa galchi; achiis koodii QR haaraa scan godhiitii yeroon isaa osoo hin darbin mirkaneessi.', currentCode: 'Koodii lakkoofsa 6 qabu ammaa', nextCodeHint: 'Seenuuf koodii amma yoo fayyadamte, isa itti aanu eegi.', startReplacement: 'Bakka buusuu jalqabi', replacementQrAlt: 'Koodii QR appii mirkaneessaa bakka bu’u', setupExpires: 'Qophiin kun tilmaamaan daqiiqaa {minutes} keessatti xumurama.', newAuthenticatorCode: 'Koodii appii mirkaneessaa haaraa irraa', confirmReplacement: 'Bakka buusuu mirkaneessi', authenticatorReplaced: 'Appiin mirkaneessaa bakka buufameera. Seensa itti aanuuf isa haaraa fayyadami.', turnOffMfa: 'MFA dhaami', turnOffMfaHelp: 'MFA dhaabuun dirqama appii mirkaneessaa balleessa, meeshaalee hunda irraa si baasa. Seensa jecha iccitiitiif jechi iccitii ammaa barbaachisa; seensa Googleef koodii appii mirkaneessaa qofa barbaachisa.', passwordForPasswordSignIn: 'Jecha iccitii ammaa (seensa jecha iccitiitiif)', turnOffMfaQuestion: 'MFA dhaamuu?', turnOffMfaConfirm: 'MFA dhaami', turnOffMfaDialog: 'Kun seensa hojii irra jiru hunda, kan kana dabalatee, xumura. Irra deebi’ii seenuu qabda.',
    recoveryCodes: 'Koodiiwwan deebisanii argachuu', recoveryCodesHelp: 'Koodiin tokko yeroo tokko qofa hojjeta. Tuuta haaraa uumuu koodiiwwan ammaa hunda haqee meeshaalee hunda irraa si baasa. Koodii appii mirkaneessaa yookaan koodii deebisanii argachuu hin fayyadamne tokkoon mirkaneessi.', verificationMethod: 'Mala mirkaneessaa', authenticatorCode: 'Koodii appii mirkaneessaa', recoveryCode: 'Koodii deebisanii argachuu', sixDigitAuthenticatorCode: 'Koodii appii mirkaneessaa lakkoofsa 6 qabu', generatingCodes: 'Koodii uumaa jira…', generateRecoveryCodes: 'Koodiiwwan deebisanii argachuu haaraa uumi', signOutAllDialog: 'Kun seensaawwan herrega kee irratti hojii irra jiran hunda xumura. Meeshaa kana irratti irra deebi’ii seenuu qabda.', tryAgainShortly: 'Boodarra irra deebi’ii yaali.', tooManyRequests: 'Yaalii baay’een taasifameera. Xiqqoo eeggadhuutii irra deebi’ii yaali.', serverError: 'RelayVault gaaffii sana xumuru hin dandeenye. Boodarra irra deebi’ii yaali.',
  },
  ti: {
    title: 'ኣካውንትን ፍቓድ ምእታውን', description: 'ዝርዝር ምእታውካን ኣብ ብዙሕ ደረጃ ዝግበር ምርግጋጽን ኣመሓድር።',
    recoveryCodesTitle: 'ኮዳት መመለሲ', recoveryCodesDescription: 'ቅንብራት MFA ተቐይሮም እዮም። ነዚ ስብስብ ምስ ኣቐመጥካ እንደገና እቶ።', newRecoveryCodesLabel: 'ሓደስቲ ኮዳት መመለሲ', saveCodesNow: 'ነዞም ኮዳት ሕጂ ኣቐምጦም', saveCodesPrivately: 'ኣብ ውልቃዊ ቦታ ኣቐምጦም። RelayVault እንደገና ኣየርእየካን።', continueToSignIn: 'ናብ ምእታው ቀጽል',
    profile: 'መገለጺ', profilePicture: 'ስእሊ መገለጺ', photoRequirements: 'JPEG፣ PNG ወይ WebP፣ ክሳብ 5 MB። ስእልታት ኣርባዕተ ኩርናዕ ኮይኖም ይቑረጹ።', choosePhoto: 'ስእሊ ምረጽ', chooseProfilePicture: 'ስእሊ መገለጺ ምረጽ', uploading: 'ይስቀል ኣሎ…', savePhoto: 'ስእሊ ኣቐምጥ', cancel: 'ኣቋርጽ', removing: 'ይወገድ ኣሎ…', removePhoto: 'ስእሊ ኣወግድ',
    photoRemoveError: 'ስእሊ ክወግድ ኣይከኣለን', photoRejected: 'ስእሊ ኣይተቐበለን', photoUploadError: 'ስእሊ ክስቀል ኣይከኣለን', photoTooLarge: 'እዚ ስእሊ ካብ 5 MB ደረት ይዓቢ። ንእሽቶ ስእሊ ምረጽካ እንደገና ፈትን።', photoRemoveFailed: 'RelayVault ነቲ ስእሊ ከወግዶ ኣይከኣለን። ድሕሪ ቁሩብ ግዜ እንደገና ፈትን።', photoProcessingFailed: 'RelayVault ነዚ ስእሊ ከስርሖ ኣይከኣለን። 5 MB ወይ ትሕቲኡ JPEG፣ PNG ወይ WebP ምረጽካ እንደገና ፈትን።', photoInvalidFallback: '5 MB ወይ ትሕቲኡ JPEG፣ PNG ወይ WebP ምረጽ።', pictureUpdated: 'ስእሊ መገለጺ ተሓዲሱ።', pictureRemoved: 'ስእሊ መገለጺ ተወጊዱ።',
    displayName: 'ዝርአ ስም', displayNameHint: 'ኣብ ኣካውንት RelayVaultካ ይርአ።', displayNameSaveError: 'ዝርአ ስም ክቕመጥ ኣይከኣለን', saving: 'ይቕመጥ ኣሎ…', saveDisplayName: 'ዝርአ ስም ኣቐምጥ', displayNameUpdated: 'ዝርአ ስም ተሓዲሱ።',
    emailAddress: 'ኢመይል ኣድራሻ', currentEmail: 'ሕጂ ዘሎ ኢመይል፦', emailHelp: 'ኢመይልካ ንምቕያር ቀረባ ግዜ ክትኣቱ የድሊ። ሓድሽ ኣድራሻኻ ምስ ኣረጋገጽካዮ ኢመይል ምእታው RelayVaultካ ይኸውን። ምስ ተቐየረ ነቲ ናይ ሕጂ ኣድራሻ ክንሕብር ኢና፤ ዝተኣሳሰረ ምእታው Google ከም ዝተኣሳሰረ ይቕጽል።', emailStatusError: 'ኩነታት ለውጢ ኢመይል ክጽዓን ኣይከኣለን', tryAgain: 'እንደገና ፈትን', checkingEmail: 'እናተጸበየ ዘሎ ለውጢ ኢመይል ይምርምር ኣሎ…', recentSignInRequired: 'ቀረባ ግዜ ክትኣቱ የድሊ', emailReauthHelp: 'በዚ ኣካውንት RelayVault እዚ እቶ። እቲ ኣድራሻ ተመሊኡ ናብዚ ክንመልሰካ ኢና፤ ንምቕጻል “መላግቦ ምርግጋጽ ስደድ” ምረጽ።', signInAgain: 'እንደገና እቶ', emailChangeError: 'ኢመይል ኣድራሻ ክቕየር ኣይከኣለን', confirmationPending: 'ምርግጋጽ ይጽበ ኣሎ', pendingEmailHelp: 'ንመላግቦ ምርግጋጽ {email} ፈትሽ። ድሕሪ 30 ደቓይቕ የብቅዕ።', canceling: 'ይስረዝ ኣሎ…', cancelEmailRequest: 'ሕቶ ሰርዝ', newEmailAddress: 'ሓድሽ ኢመይል ኣድራሻ', sending: 'ይለኣኽ ኣሎ…', sendConfirmationLink: 'መላግቦ ምርግጋጽ ስደድ', invalidEmail: 'ቅኑዕ ኢመይል ኣድራሻ ኣእቱ።', sameEmail: 'እዚ ናይ ሕጂ ኢመይል ኣድራሻኻ እዩ።', emailChangeCanceled: 'እቲ ዝጽበ ዝነበረ ለውጢ ኢመይል ተሰሪዙ።', emailAlreadyUsed: 'እዚ ኢመይል ኣድራሻ ኣብ ካልእ ኣካውንት RelayVault ይጥቀመሉ ኣሎ።', emailChangePending: 'ቅድሚ ካልእ ምጅማርካ እቲ ዝተጀመረ ለውጢ ኢመይል ኣረጋግጽ ወይ ሰርዞ።', emailLinkInvalid: 'እዚ መላግቦ ለውጢ ኢመይል ቅኑዕ ኣይኮነን፣ ግዜኡ ሓሊፉ ወይ ተጠቒምካሉ ኣለኻ። ካብ ቅንብራት ኣካውንትካ ሓድሽ መላግቦ ሕተት።',
    sessions: 'ክፍለ ግዜታት', sessionsHelp: 'እዚ ሓዊስካ፣ እዚ ኣካውንት ኣብ ዝነጥፈሎም ኩሎም መሳርሒታት ውጻእ።', sessionsError: 'ክፍለ ግዜታት ክዕጸዉ ኣይከኣሉን', signOutAllSessions: 'ካብ ኩሎም ክፍለ ግዜታት ውጻእ', signOutAllQuestion: 'ካብ ኩሎም ክፍለ ግዜታት ክትወጽእ?', signOutAllHelp: 'እዚ ንኣካውንትካ ንጡፋት ክፍለ ግዜታት ኩሎም የቋርጽ። ኣብዚ መሳርሒ እንደገና ክትኣቱ ኣለካ።',
    connectedAccounts: 'ዝተኣሳሰሩ ኣካውንታት', connectedAccountsHelp: 'Google ከም ተወሳኺ መገዲ ምእታው ክትጥቀመሉ ኣኣሳስሮ። RelayVault ንሓደ ኢመይል ካልኣይ ኣካውንት ኣይፈጥርን።', googleConnected: 'Google ምስዚ ኣካውንት ተኣሳሲሩ ኣሎ።', googleLinkError: 'Google ክኣሳሰር ኣይከኣለን', connectingGoogle: 'ምስ Google ይኣሳሰር ኣሎ…', connectGoogle: 'Google ኣኣሳስር', googleLinkedElsewhere: 'እዚ ኣካውንት Google ምስ ካልእ ኣካውንት RelayVault ተኣሳሲሩ ኣሎ።', googleGenericError: 'Google ክኣሳሰር ኣይከኣለን። እንደገና ፈትን።', googleSetupError: 'ምርግጋጽ Google ክውዳእ ኣይከኣለን። እንደገና ፈትን።',
    changePassword: 'መሕለፊ ቃል ቀይር', passwordHelp: 'መሕለፊ ቃልካ ምቕያር ንጡፋት ክፍለ ግዜታት ኩሎም ከውጽኣካ እዩ። ድሕሪኡ እንደገና እቶ።', passwordError: 'መሕለፊ ቃል ክቕየር ኣይከኣለን', incorrectCurrentPassword: 'እቲ ናይ ሕጂ መሕለፊ ቃል ኣረጋግጽ። ክፍለ ግዜ ምእታውካ እንተኣርጊ እንደገና እቶ።', newPassword: 'ሓድሽ መሕለፊ ቃል', confirmNewPassword: 'ሓድሽ መሕለፊ ቃል ኣረጋግጽ', passwordMismatch: 'እቶም ሓደስቲ መሕለፊ ቃላት ኣይሰማምዑን።', saveChanges: 'ለውጢ ኣቐምጥ',
    mfa: 'ብዙሕ ደረጃ ዘለዎ ምርግጋጽ (MFA)', mfaHelp: 'ብመሕለፊ ቃልካ ወይ ብዝተኣሳሰረ ኣካውንት Google ምስ ኣተኻ፣ ካብ መተግበሪ ምርግጋጽካ ኮድ ኣእቱ። ነቲ መተግበሪ ክትረኽቦ እንተዘይከኣልካ ኮድ መመለሲ ተጠቐም።', mfaSecurityHelp: 'ንድሕነትካ፣ ቅንብራት MFA ቅድሚ ምቕያርካ እንደገና ምእታው ከድሊ ይኽእል።', mfaError: 'እዚ ተግባር ክውዳእ ኣይከኣለን', mfaRecentSignInHelp: 'ንድሕነትካ፣ ቅድሚ ምቕጻልካ እንደገና ናብ RelayVault እቶ። ድሕሪኡ ናብ ኣካውንት ተመሊስካ እንደገና ፈትን።', signOutAndSignIn: 'ውጻእ እሞ እንደገና እቶ', signingOut: 'ይወጽእ ኣሎ…', setUpAuthenticator: 'መተግበሪ ምርግጋጽ ኣዳሉ', verifyCurrentPassword: 'መንነትካ ንምርግጋጽ ናይ ሕጂ መሕለፊ ቃል ኣእቱ።', verifyPassword: 'መሕለፊ ቃል ኣረጋግጽ', verifyLinkedGoogle: 'ምስ RelayVault ብዝተኣሳሰረ ኣካውንት Google ኣረጋግጽ።', openingGoogle: 'Google ይኽፈት ኣሎ…', verifyWithGoogle: 'ብGoogle ኣረጋግጽ', setupQrAlt: 'ናይ ምርግጋጽ ምድላው QR ኮድ', scanSetupQr: 'ነዚ ኮድ ብመተግበሪ ምርግጋጽካ ስካን ግበሮ፣ ድሕሪኡ ዘርእየካ 6 ኣሃዝ ዘለዎ ኮድ ኣእቱ።', checking: 'ይምርመር ኣሎ…', confirmSetup: 'ምድላው ኣረጋግጽ', replaceAuthenticator: 'መተግበሪ ምርግጋጽካ ተካእ', replaceAuthenticatorHelp: 'ካብ ናይ ሕጂ መተግበሪ ምርግጋጽካ ሓድሽ ኮድ ኣእቱ፣ ድሕሪኡ ነቲ ሓድሽ QR ኮድ ስካን ግበሮን ቅድሚ ምውድኡ ኣረጋግጾን።', currentCode: 'ናይ ሕጂ 6 ኣሃዝ ኮድ', nextCodeHint: 'ንምእታው ሕጂ ኮድ እንተተጠቒምካ፣ ነቲ ዝቕጽል ተጸበ።', startReplacement: 'ምትካእ ጀምር', replacementQrAlt: 'ናይ ምትካእ መተግበሪ ምርግጋጽ QR ኮድ', setupExpires: 'እዚ ምድላው ብግምት ድሕሪ {minutes} ደቓይቕ የብቅዕ።', newAuthenticatorCode: 'ካብ ሓድሽ መተግበሪ ምርግጋጽ ዝመጸ ኮድ', confirmReplacement: 'ምትካእ ኣረጋግጽ', authenticatorReplaced: 'መተግበሪ ምርግጋጽ ተተኪኡ። ንዝቕጽል ምእታውካ ነቲ ሓድሽ ተጠቐም።', turnOffMfa: 'MFA ኣጥፍእ', turnOffMfaHelp: 'MFA ምጥፋእ ግዴታ መተግበሪ ምርግጋጽ የልግስን ካብ ኩሎም መሳርሒታት የውጽኣካን። ብመሕለፊ ቃል ንምእታው ናይ ሕጂ መሕለፊ ቃል የድሊ፤ ብGoogle ንምእታው ኮድ ምርግጋጽ ጥራይ የድሊ።', passwordForPasswordSignIn: 'ናይ ሕጂ መሕለፊ ቃል (ብመሕለፊ ቃል ንምእታው)', turnOffMfaQuestion: 'MFA ኣጥፊእካ?', turnOffMfaConfirm: 'MFA ኣጥፍእ', turnOffMfaDialog: 'እዚ እዚ ሓዊሱ ንኩሎም ንጡፋት ክፍለ ግዜታት የቋርጽ። እንደገና ክትኣቱ ኣለካ።',
    recoveryCodes: 'ኮዳት መመለሲ', recoveryCodesHelp: 'ነፍሲ ወከፍ ኮድ ሓንሳብ ጥራይ ይሰርሕ። ሓድሽ ስብስብ ምፍጣር ንኩሎም ናይ ሕጂ ኮዳት የስርዝን ካብ ኩሎም መሳርሒታት የውጽኣካን። ብኮድ መተግበሪ ምርግጋጽ ወይ ዘይተጠቕምካሉ ኮድ መመለሲ ኣረጋግጽ።', verificationMethod: 'ኣገባብ ምርግጋጽ', authenticatorCode: 'ኮድ ምርግጋጽ', recoveryCode: 'ኮድ መመለሲ', sixDigitAuthenticatorCode: '6 ኣሃዝ ዘለዎ ኮድ ምርግጋጽ', generatingCodes: 'ኮዳት ይፈጠሩ ኣለዉ…', generateRecoveryCodes: 'ሓደስቲ ኮዳት መመለሲ ፍጠር', signOutAllDialog: 'እዚ ንኣካውንትካ ንጡፋት ክፍለ ግዜታት ኩሎም የቋርጽ። ኣብዚ መሳርሒ እንደገና ክትኣቱ ኣለካ።', tryAgainShortly: 'ድሕሪ ቁሩብ ግዜ እንደገና ፈትን።', tooManyRequests: 'ብዙሓት ፈተነታት ተገይሮም። ቁሩብ ተጸበ እሞ እንደገና ፈትን።', serverError: 'RelayVault ነቲ ሕቶ ከማልእ ኣይከኣለን። ድሕሪ ቁሩብ ግዜ እንደገና ፈትን።',
  },
};

export const formatAccountCopy = (template: string, values: Record<string, string | number> = {}) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
