import { bindings, defineConfig, triggers } from 'cf/config';
import { readFileSync } from 'node:fs';

export default defineConfig(({ mode, isPreview }) => {
  if (isPreview) throw new Error('Preview deployments are disabled for this project.');
  if (mode !== 'production') {
    throw new Error('Use explicit production mode; permanent staging has been retired.');
  }
  const resources = JSON.parse(readFileSync(new URL('./deploy/resources.json', import.meta.url), 'utf8'));
  const target = resources.production;
  if (!/^[a-f0-9]{32}$/i.test(target?.namespaceId ?? '')) {
    throw new Error('Missing or invalid production namespaceId in deploy/resources.json.');
  }
  if (target.worker !== 'github-profile-prod') {
    throw new Error('Production must target github-profile-prod.');
  }
  return {
    accountId: '3cd944aab212b5cb1b7066e32f17b426',
    worker: {
      name: target.worker,
      entrypoint: 'src/index.mjs',
      // Keep local verification and deployment on the pinned workerd's supported date.
      compatibilityDate: '2026-10-13',
      workersDev: true,
      previewUrls: false,
      env: {
        PROFILE_STATS: bindings.kv({ id: target.namespaceId }),
        GITHUB_USERNAME: bindings.text('afadesigns'),
        ENABLE_REFRESH: bindings.text('true'),
        GITHUB_TOKEN: bindings.secret(),
        GITHUB_CENSUS_TOKEN: bindings.secret(),
      },
      triggers: [triggers.scheduled({ schedule: '0 * * * *' })],
      observability: {
        enabled: true,
        redactQueryString: true,
        logs: { enabled: true },
        traces: { enabled: true, headSamplingRate: 0.01 },
      },
    },
  };
});
