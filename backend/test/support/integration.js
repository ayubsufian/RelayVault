import test from 'node:test';

const runId = process.env.RELAYVAULT_TEST_RUN_ID;
const isIntegrationRun = process.env.RUN_INTEGRATION_TESTS === 'true';

if (isIntegrationRun) {
  let databaseName = '';
  try {
    databaseName = decodeURIComponent(new URL(process.env.MONGODB_URI).pathname.replace(/^\//, ''));
  } catch {
    // The validation below reports a single actionable error for invalid runner state.
  }

  if (
    process.env.NODE_ENV !== 'test'
    || !/^[a-f0-9]{16}$/i.test(runId || '')
    || databaseName !== `relayvault_test_${runId}`
  ) {
    throw new Error('Run integration tests with npm run test:integration so they use isolated test services.');
  }
}

export const integrationTest = isIntegrationRun
  ? test
  : (name, fn) => test(name, { skip: 'Run npm run test:integration with dedicated test services' }, fn);

export const mockBrevoProvider = (context) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const requestUrl = typeof input === 'string' || input instanceof URL ? String(input) : input.url;
    if (new URL(requestUrl).hostname === 'api.brevo.com') {
      return new Response(JSON.stringify({ messageId: 'test-message-id' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  };
  context.after(() => { globalThis.fetch = originalFetch; });
};
