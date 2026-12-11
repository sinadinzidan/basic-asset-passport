import { describe, expect, it } from 'vitest';

import { createSceneRepository } from '../../services/assets/three-d/sceneRepository';
import { makeMockThreeDContext, MOCK_VIEWER_UNAVAILABLE_MESSAGE } from '../mockThreeDContext';

describe(makeMockThreeDContext.name, () => {
  it('has no scenes to list, so the 3D view shows that none were found', async () => {
    const context = makeMockThreeDContext();

    await expect(createSceneRepository(context).listScenes()).resolves.toEqual([]);
  });

  it('has no 3D viewer to give', async () => {
    const context = makeMockThreeDContext();

    await expect(context.createViewer(document.createElement('div'))).rejects.toThrow(
      MOCK_VIEWER_UNAVAILABLE_MESSAGE,
    );
  });

  it('answers every other lookup with nothing', async () => {
    const context = makeMockThreeDContext();

    await expect(context.instances.list({ instanceType: 'node' })).resolves.toEqual({ items: [] });
    await expect(context.instances.query({ with: {}, select: {} })).resolves.toEqual({ items: {} });
    await expect(context.instances.retrieve({ items: [] })).resolves.toEqual({ items: [] });
    await expect(context.revisions3D.retrieve3DNodes(1, 2, [])).resolves.toEqual([]);
    await expect(
      context.assetMappings3D.list(1, 2, { limit: 1, getDmsInstances: true }).autoPagingToArray(),
    ).resolves.toEqual([]);
  });

  it('runs the animation frames of the window', () => {
    const { frames } = makeMockThreeDContext();
    const handle = frames.request(() => {});

    expect(() => frames.cancel(handle)).not.toThrow();
  });
});
