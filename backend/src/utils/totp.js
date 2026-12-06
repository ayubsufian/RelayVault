import { generateSecret, generateURI, verifySync } from 'otplib';

// Allow one prior time step for entry delay; never accept a future-step code.
const epochTolerance = [30, 0];

const authenticator = {
  generateSecret: () => generateSecret(20),
  keyuri: (label, issuer, secret) => generateURI({ label, issuer, secret }),
  verify: ({ token, secret }) =>
    verifySync({ token, secret, epochTolerance }).valid,
};
export { authenticator };
