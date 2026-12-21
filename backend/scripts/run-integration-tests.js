import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createClient } from 'redis';

const backendRoot = fileURLToPath(new URL('..', import.meta.url));
const parseEnvFile = (filePath) => {
  try {
    return dotenv.parse(readFileSync(filePath));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
};
const applicationEnvironment = {
  ...parseEnvFile(path.join(backendRoot, '.env')),
  ...process.env,
};
const integrationEnvironment = {
  ...parseEnvFile(path.join(backendRoot, '.env.test')),
  ...process.env,
};

const reportFailure = (message) => {
  console.error(`Integration test setup failed: ${message}`);
  process.exitCode = 1;
};

const safeErrorMessage = (error) => String(error.message || error)
  .replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, '$1[redacted]@')
  .replace(/(rediss?:\/\/)[^@\s]+@/gi, '$1[redacted]@');

const parseMongoUri = (value, variableName) => {
  let uri;
  try {
    uri = new URL(value);
  } catch {
    throw new Error(`${variableName} must be a valid MongoDB URI`);
  }
  if (!['mongodb:', 'mongodb+srv:'].includes(uri.protocol)) {
    throw new Error(`${variableName} must use mongodb:// or mongodb+srv://`);
  }
  return uri;
};

const mongoDatabaseName = (uri) => decodeURIComponent(uri.pathname.replace(/^\//, ''));
const mongoDeploymentTarget = (uri) => {
  const hostname = uri.hostname.toLowerCase();
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
    return `<loopback>:${uri.port || '27017'}`;
  }
  return hostname;
};

const redisTarget = (value, variableName) => {
  let uri;
  try {
    uri = new URL(value);
  } catch {
    throw new Error(`${variableName} must be a valid Redis URI`);
  }
  if (!['redis:', 'rediss:'].includes(uri.protocol)) {
    throw new Error(`${variableName} must use redis:// or rediss://`);
  }
  const database = uri.pathname.replace(/^\//, '') || '0';
  if (!/^\d+$/.test(database)) {
    throw new Error(`${variableName} must select a numeric Redis database`);
  }
  const defaultPort = uri.protocol === 'rediss:' ? '6380' : '6379';
  const hostname = uri.hostname.toLowerCase();
  const normalizedHostname = ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
    ? '<loopback>'
    : hostname;
  return `${normalizedHostname}:${uri.port || defaultPort}/${database}`;
};

let testMongoUri;
let testRedisUrl;
let runId;
try {
  if (!integrationEnvironment.TEST_MONGODB_URI || !integrationEnvironment.TEST_REDIS_URL) {
    throw new Error('copy backend/.env.test.example to backend/.env.test and configure both test service URIs');
  }

  const configuredTestMongoUri = parseMongoUri(integrationEnvironment.TEST_MONGODB_URI, 'TEST_MONGODB_URI');
  if (mongoDatabaseName(configuredTestMongoUri) !== 'relayvault_test') {
    throw new Error('TEST_MONGODB_URI must name the dedicated relayvault_test database');
  }

  if (applicationEnvironment.MONGODB_URI) {
    const applicationMongoUri = parseMongoUri(applicationEnvironment.MONGODB_URI, 'MONGODB_URI');
    if (mongoDeploymentTarget(applicationMongoUri) === mongoDeploymentTarget(configuredTestMongoUri)) {
      throw new Error('TEST_MONGODB_URI must target a MongoDB deployment separate from MONGODB_URI');
    }
  }

  if (!applicationEnvironment.REDIS_URL) {
    throw new Error('backend/.env must define the normal REDIS_URL so test isolation can be checked');
  }
  const applicationRedisTarget = redisTarget(applicationEnvironment.REDIS_URL, 'REDIS_URL');
  const configuredTestRedisTarget = redisTarget(integrationEnvironment.TEST_REDIS_URL, 'TEST_REDIS_URL');
  if (applicationRedisTarget === configuredTestRedisTarget) {
    throw new Error('TEST_REDIS_URL must select a Redis endpoint or database different from REDIS_URL');
  }

  runId = randomBytes(8).toString('hex');
  testMongoUri = new URL(configuredTestMongoUri.href);
  testMongoUri.pathname = `/relayvault_test_${runId}`;
  testRedisUrl = integrationEnvironment.TEST_REDIS_URL;
} catch (error) {
  reportFailure(error.message);
}

if (process.exitCode) {
  process.exit(process.exitCode);
}

const childEnvironment = { ...process.env };
delete childEnvironment.TEST_MONGODB_URI;
delete childEnvironment.TEST_REDIS_URL;
Object.assign(childEnvironment, {
  NODE_ENV: 'test',
  PORT: '4000',
  TRUST_PROXY: '0',
  METRICS_TOKEN: 'integration-test-metrics-token',
  SESSION_ABSOLUTE_DAYS: '30',
  SESSION_IDLE_DAYS: '7',
  CLIENT_URL: 'http://localhost:3000',
  ACCESS_TOKEN_SECRET: randomBytes(32).toString('base64url'),
  REFRESH_TOKEN_SECRET: randomBytes(32).toString('base64url'),
  MFA_REAUTH_SECRET: randomBytes(32).toString('base64url'),
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  HANDOFF_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  BREVO_API_KEY: 'integration-test-provider-is-mocked',
  BREVO_SENDER_EMAIL: 'relayvault-test@example.test',
  BREVO_SENDER_NAME: 'RelayVault integration tests',
  GOOGLE_CLIENT_ID: 'integration-test-client-id',
  GOOGLE_CLIENT_SECRET: 'integration-test-client-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:4000/api/v1/auth/google/callback',
  GOOGLE_LINK_REDIRECT_URI: 'http://localhost:4000/api/v1/auth/google/link/callback',
  GOOGLE_MFA_REAUTH_REDIRECT_URI: 'http://localhost:4000/api/v1/auth/google/mfa-reauth/callback',
  MONGODB_URI: testMongoUri.href,
  REDIS_URL: testRedisUrl,
  RUN_INTEGRATION_TESTS: 'true',
  RELAYVAULT_TEST_RUN_ID: runId,
});

let redisClient;
let mongoReady = false;
let exitCode = 1;

try {
  redisClient = createClient({
    url: testRedisUrl,
    socket: {
      connectTimeout: 5_000,
      reconnectStrategy: (retries) => retries < 3
        ? (retries + 1) * 250
        : new Error('Redis test service could not be reached after three retries'),
    },
  });
  redisClient.on('error', () => {});
  await redisClient.connect();
  await redisClient.flushDb();

  const mongoProbe = await mongoose.createConnection(testMongoUri.href, {
    serverSelectionTimeoutMS: 5_000,
  }).asPromise();
  await mongoProbe.close();
  mongoReady = true;

  const result = spawnSync(
    process.execPath,
    ['--test', '--test-concurrency=1', 'test/integration/**/*.test.js'],
    { cwd: backendRoot, env: childEnvironment, stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  exitCode = Number.isInteger(result.status) ? result.status : 1;
} catch (error) {
  console.error(`Integration test run failed: ${safeErrorMessage(error)}`);
  exitCode = 1;
} finally {
  if (redisClient?.isOpen) {
    try {
      await redisClient.flushDb();
    } catch (error) {
      console.error(`Redis test cleanup failed: ${safeErrorMessage(error)}`);
      exitCode = 1;
    }
    try {
      await redisClient.quit();
    } catch (error) {
      console.error(`Redis test disconnect failed: ${safeErrorMessage(error)}`);
      exitCode = 1;
    }
  }

  if (mongoReady) {
    try {
      const cleanupConnection = await mongoose.createConnection(testMongoUri.href, {
        serverSelectionTimeoutMS: 5_000,
      }).asPromise();
      try {
        await cleanupConnection.dropDatabase();
      } finally {
        await cleanupConnection.close();
      }
    } catch (error) {
      console.error(`MongoDB test cleanup failed: ${safeErrorMessage(error)}`);
      exitCode = 1;
    }
  }
}

process.exitCode = exitCode;
