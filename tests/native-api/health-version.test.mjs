import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';

// Real native Node ESM imports: no tsx/Bun, bundler, or alias loader.
// Each test imports the actual Vercel handler so a module-init regression fails
// independently for both routes before any response assertions.
async function exerciseHandler(importHandler, checkPayload) {
  const { default: handler } = await importHandler();
  assert.equal(typeof handler, 'function');

  const server = createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const endpoint = `http://127.0.0.1:${server.address().port}/`;
    const get = await fetch(endpoint);
    assert.equal(get.status, 200);
    assert.match(get.headers.get('content-type') ?? '', /^application\/json/);
    assert.match(get.headers.get('cache-control') ?? '', /no-store/);
    assert.equal(get.headers.get('x-content-type-options'), 'nosniff');
    checkPayload(await get.json());

    const head = await fetch(endpoint, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');

    const post = await fetch(endpoint, { method: 'POST' });
    assert.equal(post.status, 405);
    assert.deepEqual(await post.json(), { error: 'METHOD_NOT_ALLOWED' });
  } finally {
    await new Promise((resolve, reject) => {
      server.close((err) => err ? reject(err) : resolve());
    });
  }
}

test('health serverless entry point loads in native Node and reports safe demo locks', async () => {
  await exerciseHandler(() => import('../../api/health.ts'), (payload) => {
    assert.equal(payload.status, 'ok');
    assert.equal(payload.service, 'VietSource Global API');
    assert.match(payload.version, /^\d+\.\d+\.\d+$/);
    assert.equal(payload.paymentsMode, 'sandbox_disabled');
    assert.deepEqual(payload.commercialLocks, {
      ai: false,
      realPayments: false,
      realEscrow: false,
      realFactoring: false,
      realCredit: false,
    });
    assert.equal(payload.aiSourcingConfigured, false);
  });
});

test('version serverless entry point loads in native Node and returns valid version metadata', async () => {
  await exerciseHandler(() => import('../../api/version.ts'), (payload) => {
    assert.match(payload.semver, /^\d+\.\d+\.\d+$/);
    assert.equal(payload.version, `v${payload.semver}`);
    assert.ok(payload.releaseCandidate);
    assert.ok(payload.releaseDate);
  });
});
