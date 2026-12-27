import type { LanguageCode } from './i18n';

export type AuthCopy = {
  metaTitle: string;
  metaDescription: string;
  heroDescription: string;
  heroStepOne: string;
  heroStepTwo: string;
  heroTagline: string;
  home: string;
  loginTitle: string;
  loginDescription: string;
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
    heroDescription: 'RelayVault sends unique opening links to people you trust. You choose how many links can reveal your instructions.',
    heroStepOne: 'Write your instructions',
    heroStepTwo: 'Choose who receives them',
    heroTagline: 'Time-limited. Opened once. Shared with care.',
    home: 'Home',
    loginTitle: 'Welcome back',
    loginDescription: 'Sign in to see the instructions you have prepared.',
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
    heroDescription: 'RelayVault ልዩ የመክፈቻ አገናኞችን ለምታምኗቸው ሰዎች ይልካል። መመሪያዎችዎን ስንት አገናኞች ሊያሳዩ እንደሚችሉ እርስዎ ይወስናሉ።',
    heroStepOne: 'መመሪያዎችዎን ይጻፉ',
    heroStepTwo: 'ማን እንደሚቀበላቸው ይምረጡ',
    heroTagline: 'ጊዜው የተገደበ። አንድ ጊዜ ይከፈታል። በጥንቃቄ ይጋራል።',
    home: 'መነሻ',
    loginTitle: 'እንኳን ተመለሱ',
    loginDescription: 'ያዘጋጁትን መመሪያዎች ለማየት ይግቡ።',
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
    heroDescription: 'RelayVault hidhaawwan banuu adda ta’an namoota ati amantuuf erga. Qajeelfamoota kee hidhaawwan meeqa akka mul’isan ati filatta.',
    heroStepOne: 'Qajeelfamoota kee barreessi',
    heroStepTwo: 'Eenyu akka fudhatu filadhu',
    heroTagline: 'Yeroon isaa daangeffame. Al tokko banama. Of eeggannoodhaan qoodame.',
    home: 'Fuula jalqabaa',
    loginTitle: 'Baga deebi’e',
    loginDescription: 'Qajeelfamoota qopheessite ilaaluuf seeni.',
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
    heroDescription: 'RelayVault ፍሉያት መኽፈቲ ሊንክታት ናብ እትኣምኖም ሰባት ይልእኽ። መን ነቶም መምርሒታትካ ክርኢ ከም ዝኽእል ንስኻ ትመርጽ።',
    heroStepOne: 'መምርሒታትካ ጽሓፍ',
    heroStepTwo: 'መን ከም ዝቕበሎም ምረጽ',
    heroTagline: 'ግዜኡ ዝተወሰነ። ሓንሳብ ይኽፈት። ብጥንቃቐ ይካፈል።',
    home: 'መበገሲ ገጽ',
    loginTitle: 'እንቋዕ ብደሓን ተመለስኩም',
    loginDescription: 'ዘዳለውካዮም መምርሒታት ንምርኣይ እቶ።',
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
