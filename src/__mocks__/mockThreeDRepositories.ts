import { MODEL } from '../config/model';
import { getInstanceKey } from '../lib/instanceKey';
import type { SceneRepository } from '../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../services/assets/three-d/threeDModelRepository';
import type { TwinScene } from '../types/scene';
import type { TwinAsset, TwinAssetFact, TwinAssetMapping, TwinContext } from '../types/twin';

import { MOCK_ASSETS, MOCK_RMDM_VIEW_SPACE, MOCK_VIEW_VERSION } from './mockAssetData';

export const MOCK_SCENE_NAME = 'Mock scene (no 3D model)';
const MOCK_SCENE_EXTERNAL_ID = 'mock-scene';
const MOCK_MODEL_ID = 1;
const MOCK_REVISION_ID = 1;
const MOCK_SUBTREE_SIZE = 1;
const LEFT_OUT_OF_3D_EVERY = 5;
const LEFT_OUT_OF_3D_REMAINDER = 4;

const MOCK_FACT_PROPERTIES = [
  { identifier: 'plantName', key: 'Plant' },
  { identifier: 'flocStatus', key: 'Status' },
  { identifier: 'abcIndicatorName', key: 'Criticality' },
] as const;

const MOCK_SCENE: TwinScene = {
  key: `scene:${MOCK_SCENE_EXTERNAL_ID}`,
  instanceId: { space: 'scene', externalId: MOCK_SCENE_EXTERNAL_ID },
  name: MOCK_SCENE_NAME,
  models: [
    {
      modelId: MOCK_MODEL_ID,
      revisionId: MOCK_REVISION_ID,
      transform: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    },
  ],
};

export function makeMockSceneRepository(): SceneRepository {
  return { listScenes: () => Promise.resolve([MOCK_SCENE]) };
}

export const MOCK_ASSETS_IN_3D = MOCK_ASSETS.filter(
  (_asset, index) => index % LEFT_OUT_OF_3D_EVERY !== LEFT_OUT_OF_3D_REMAINDER,
);

export function makeMockThreeDModelRepository(): ThreeDModelRepository {
  const mappings: TwinAssetMapping[] = MOCK_ASSETS_IN_3D.map((asset, index) => ({
    assetKey: getInstanceKey(asset),
    nodeId: index + 1,
    treeIndex: index + 1,
    subtreeSize: MOCK_SUBTREE_SIZE,
  }));

  const assets: TwinAsset[] = MOCK_ASSETS_IN_3D.map((asset, index) => {
    const properties =
      asset.properties?.[MOCK_RMDM_VIEW_SPACE]?.[`${MODEL.views.asset}/${MOCK_VIEW_VERSION}`] ?? {};

    const metadata: TwinAssetFact[] = MOCK_FACT_PROPERTIES.flatMap(({ identifier, key }) => {
      const value = properties[identifier];

      return typeof value === 'string' ? [{ key, value }] : [];
    });

    const name = properties[MODEL.properties.asset.name];
    const description = properties[MODEL.properties.asset.description];

    return {
      assetKey: getInstanceKey(asset),
      name: typeof name === 'string' ? name : asset.externalId,
      description: typeof description === 'string' ? description : undefined,
      metadata,
      nodeId: index + 1,
      treeIndex: index + 1,
      subtreeSize: MOCK_SUBTREE_SIZE,
      mappedNodeCount: 1,
    };
  });

  const context: TwinContext = { assets, mappings };

  return {
    loadContext: () => Promise.resolve(context),
  };
}
