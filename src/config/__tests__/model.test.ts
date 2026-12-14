import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadModel() {
  vi.resetModules();
  const { MODEL } = await import('../model');

  return MODEL;
}

describe('MODEL', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses the default data model when no environment variables are set', async () => {
    vi.stubEnv('VITE_DM_SPACE', '');
    vi.stubEnv('VITE_DM_EXTERNAL_ID', '');
    vi.stubEnv('VITE_DM_VERSION', '');
    vi.stubEnv('VITE_DM_INSTANCE_SPACE', '');

    const model = await loadModel();

    expect(model.space).toBe('sp-asset-passport');
    expect(model.externalId).toBe('Asset_Passport');
    expect(model.version).toBe('1');
    expect(model.instanceSpace).toBe('sp-asset-passport-data');
  });

  it('takes the data model identity from the environment', async () => {
    vi.stubEnv('VITE_DM_SPACE', 'sp-mock');
    vi.stubEnv('VITE_DM_EXTERNAL_ID', 'Mock_Passport');
    vi.stubEnv('VITE_DM_VERSION', 'v7');
    vi.stubEnv('VITE_DM_INSTANCE_SPACE', 'sp-mock-data');

    const model = await loadModel();

    expect(model.space).toBe('sp-mock');
    expect(model.externalId).toBe('Mock_Passport');
    expect(model.version).toBe('v7');
    expect(model.instanceSpace).toBe('sp-mock-data');
  });

  it('keeps the view names fixed', async () => {
    vi.stubEnv('VITE_DM_SPACE', 'sp-mock');

    const model = await loadModel();

    expect(model.views.asset).toBe('Asset');
  });
});
