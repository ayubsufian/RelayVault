import { startServer } from './server.js';
import { logger } from './utils/logger.js';

let runtime;
const shutdown = async (signal, exitCode = 0) => {
  logger.info('Shutdown requested', { signal });
  await runtime?.stop();
  process.exit(exitCode);
};

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));
process.once('uncaughtException', (error) => { logger.error('Uncaught exception', { error }); shutdown('uncaughtException', 1); });
process.once('unhandledRejection', (reason) => { logger.error('Unhandled promise rejection', { reason }); shutdown('unhandledRejection', 1); });

startServer().then((started) => { runtime = started; }).catch((error) => { logger.error('Application startup failed', { error }); process.exit(1); });
