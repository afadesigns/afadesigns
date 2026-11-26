import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import configure from '../cloudflare.config.ts';

test('production configuration preserves the live profile target and hourly collection', () => {
  const resources = JSON.parse(readFileSync(new URL('../deploy/resources.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(resources).sort(), ['accountId', 'production']);
  const config = configure({ mode: 'production', isPreview: false });
  assert.equal(config.accountId, resources.accountId);
  assert.equal(config.worker.name, 'github-profile-prod');
  assert.deepEqual(config.worker.env.PROFILE_STATS, { type: 'kv', id: resources.production.namespaceId });
  assert.deepEqual(config.worker.env.ENABLE_REFRESH, { type: 'text', value: 'true' });
  assert.deepEqual(config.worker.env.GITHUB_TOKEN, { type: 'secret' });
  assert.deepEqual(config.worker.env.GITHUB_CENSUS_TOKEN, { type: 'secret' });
  assert.deepEqual(config.worker.triggers, [{ type: 'scheduled', schedule: '0 * * * *' }]);
  assert.equal(config.worker.workersDev, true);
  assert.equal(config.worker.previewUrls, false);
});

for (const mode of ['stage', 'staging', 'development', undefined]) {
  test(`retired or implicit mode ${String(mode)} cannot select a deployment target`, () => {
    assert.throws(
      () => configure({ mode, isPreview: false }),
      /Use explicit production mode/
    );
  });
}

test('preview deployment remains disabled even with production mode', () => {
  assert.throws(
    () => configure({ mode: 'production', isPreview: true }),
    /Preview deployments are disabled/
  );
});
