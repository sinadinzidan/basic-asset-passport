import { describe, expect, it } from 'vitest';

import { MOCK_ASSETS } from '../mockAssetData';
import {
  makeMockSceneRepository,
  makeMockThreeDModelRepository,
  MOCK_SCENE_NAME,
} from '../mockThreeDRepositories';

describe(makeMockSceneRepository.name, () => {
  it('lists one scene whose name says it has no 3D model', async () => {
    const scenes = await makeMockSceneRepository().listScenes();

    expect(scenes.map((scene) => scene.name)).toEqual([MOCK_SCENE_NAME]);
    expect(MOCK_SCENE_NAME).toContain('no 3D model');
  });
});

describe(makeMockThreeDModelRepository.name, () => {
  it('lists every dummy register asset, keyed by its own instance id', async () => {
    const context = await makeMockThreeDModelRepository().loadContext({
      modelId: 1,
      revisionId: 1,
    });

    expect(context.assets).toHaveLength(MOCK_ASSETS.length);
    expect(context.assets[0]).toMatchObject({
      assetKey: `${MOCK_ASSETS[0].space}:${MOCK_ASSETS[0].externalId}`,
      name: 'Cooling Water Pump 1',
      description: 'North Plant process unit 1',
    });
    expect(context.mappings).toHaveLength(MOCK_ASSETS.length);
  });

  it('gives the plant, status and criticality as fields', async () => {
    const { assets } = await makeMockThreeDModelRepository().loadContext({
      modelId: 1,
      revisionId: 1,
    });

    expect(assets[0].metadata.map((fact) => fact.key)).toEqual(['Plant', 'Status', 'Criticality']);
  });

  it('has no node details', async () => {
    await expect(
      makeMockThreeDModelRepository().getNode({ modelId: 1, revisionId: 1 }, 1),
    ).resolves.toBeUndefined();
  });
});
