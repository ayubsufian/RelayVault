import { generateSecret, generateURI, verifySync } from 'otplib';

const authenticator = {
  generateSecret: () => generateSecret(20),
  keyuri: (label, issuer, secret) => generateURI({ label, issuer, secret }),
  verify: ({ token, secret }) => verifySync({ token, secret }).valid,
};
export { authenticator };
