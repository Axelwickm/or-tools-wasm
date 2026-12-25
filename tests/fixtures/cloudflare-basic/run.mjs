import assert from 'node:assert/strict';
import { unstable_dev } from 'wrangler';

async function run(script, compatibilityFlags) {
  const worker = await unstable_dev(script, {
    local: true, ip: '127.0.0.1', port: 0, inspectorPort: 0,
    compatibilityFlags,
    compatibilityDate: '2026-11-09', experimental: { disableExperimentalWarning: true },
  });
  try {
    for (let i = 0; i < 2; i++) {
      const response = await worker.fetch();
      const body = await response.text();
      assert.equal(response.status, 200, body.slice(0, 1000));
      assert.equal(body, 'OK');
    }
    console.log(script, compatibilityFlags, 'passed');
  } finally {
    await worker.stop();
  }
}

for (const script of ['standalone.ts', 'full.ts']) {
  await run(script, []);
  await run(script, ['nodejs_compat']);
}
