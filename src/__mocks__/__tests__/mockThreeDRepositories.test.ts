import { describe, expect, it } from 'vitest';

import { MOCK_ASSETS } from '../mockAssetData';
import {
  makeMockSceneRepository,
  makeMockThreeDModelRepository,
  MOCK_ASSETS_IN_3D,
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
  it('lists the dummy register assets in 3D, keyed by their own instance id', async () => {
    const context = await makeMockThreeDModelRepository().loadContext({
      modelId: 1,
      revisionId: 1,
    });

    expect(context.assets).toHaveLength(MOCK_ASSETS_IN_3D.length);
    expect(context.assets[0]).toMatchObject({
      assetKey: `${MOCK_ASSETS[0].space}:${MOCK_ASSETS[0].externalId}`,
      name: 'Cooling Water Pump 1',
      description: 'North Plant process unit 1',
    });
    expect(context.mappings).toHaveLength(MOCK_ASSETS_IN_3D.length);
  });

  it('leaves every fifth register asset out of 3D', async () => {
    const context = await makeMockThreeDModelRepository().loadContext({
      modelId: 1,
      revisionId: 1,
    });
    const keys = context.assets.map((asset) => asset.assetKey);

    expect(MOCK_ASSETS_IN_3D).toHaveLength(20);
    expect(keys).not.toContain(`${MOCK_ASSETS[4].space}:${MOCK_ASSETS[4].externalId}`);
    expect(keys).toContain(`${MOCK_ASSETS[5].space}:${MOCK_ASSETS[5].externalId}`);
  });

  it('gives the plant, status and criticality as fields', async () => {
    const { assets } = await makeMockThreeDModelRepository().loadContext({
      modelId: 1,
      revisionId: 1,
    });

    expect(assets[0].metadata.map((fact) => fact.key)).toEqual(['Plant', 'Status', 'Criticality']);
  });
});
