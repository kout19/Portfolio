const assert = require('node:assert/strict');
const net = require('node:net');
const { test } = require('node:test');
const {
  formatStartupError,
  listen,
  validateStartupEnvironment,
} = require('../server');

test('startup preflight reports every required environment variable', () => {
  const keys = ['SECRET_KEY', 'MONGO_URI'];
  const originalValues = Object.fromEntries(
    keys.map((key) => [key, process.env[key]])
  );
  keys.forEach((key) => delete process.env[key]);

  try {
    assert.throws(
      validateStartupEnvironment,
      /SECRET_KEY, MONGO_URI/
    );
  } finally {
    keys.forEach((key) => {
      if (originalValues[key] === undefined) delete process.env[key];
      else process.env[key] = originalValues[key];
    });
  }
});

test('startup diagnostic stacks redact credentials and API tokens', () => {
  const secretValues = {
    MONGO_URI: 'mongodb+srv://db-user:db-password@cluster.example/db',
    SECRET_KEY: 'test-secret-value',
    GEMINI_API_KEY: `AIza${'x'.repeat(32)}`,
    SMTP_PASS: 'smtp-password-value',
  };
  const rawToken = `eyJ${'a'.repeat(12)}.${'b'.repeat(12)}.${'c'.repeat(12)}`;
  const originalValues = Object.fromEntries(
    Object.keys(secretValues).map((key) => [key, process.env[key]])
  );
  Object.assign(process.env, secretValues);

  try {
    const error = new Error(
      `Could not connect to ${secretValues.MONGO_URI}; secret=${secretValues.SECRET_KEY}; api_key=${secretValues.GEMINI_API_KEY}; password=${secretValues.SMTP_PASS}; Bearer test-token-value; raw=${rawToken}`
    );
    const diagnostic = formatStartupError(error);

    assert.match(diagnostic, /Could not connect/);
    Object.values(secretValues).forEach((secret) => {
      assert.equal(diagnostic.includes(secret), false);
    });
    assert.equal(diagnostic.includes(rawToken), false);
    assert.match(diagnostic, /\[REDACTED\]/);
  } finally {
    Object.keys(secretValues).forEach((key) => {
      if (originalValues[key] === undefined) delete process.env[key];
      else process.env[key] = originalValues[key];
    });
  }
});

test('listen rejects port conflicts instead of leaving startup unhandled', async () => {
  const occupiedServer = net.createServer();
  await new Promise((resolve, reject) => {
    occupiedServer.once('error', reject);
    occupiedServer.listen(0, resolve);
  });

  try {
    const port = occupiedServer.address().port;
    await assert.rejects(listen(port), { code: 'EADDRINUSE' });
  } finally {
    await new Promise((resolve) => occupiedServer.close(resolve));
  }
});
