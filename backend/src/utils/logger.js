const redact = (value) => String(value)
  .replace(/((?:mongodb(?:\+srv)?|rediss?):\/\/)[^@\s]+@/gi, '$1[REDACTED]@')
  .replace(/(authorization\s*:\s*bearer\s+)[^\s]+/gi, '$1[REDACTED]')
  .replace(/((?:password|token|secret|api[-_]?key|cookie)\s*[=:]\s*)[^\s,;]+/gi, '$1[REDACTED]');
const serializeError = (error) => error instanceof Error
  ? { name: error.name, message: redact(error.message), stack: redact(error.stack || '') }
  : error;
const write = (level, message, context = {}) => {
  const record = { timestamp: new Date().toISOString(), level, message, ...context };
  if (record.error) record.error = serializeError(record.error);
  if (record.reason) record.reason = serializeError(record.reason);
  process.stdout.write(`${JSON.stringify(record)}\n`);
};
export const logger = { info: (message, context) => write('info', message, context), warn: (message, context) => write('warn', message, context), error: (message, context) => write('error', message, context) };
