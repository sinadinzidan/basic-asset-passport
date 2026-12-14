import { vi } from 'vitest';

import type { TwinScene, TwinSceneAsset, TwinSceneModel } from '../types/scene';
import type { ThreeDContextType } from '../types/threeDContext';
import type { TwinModelReference } from '../types/twin';
import type { TwinViewerPort } from '../types/twinViewer';

import { buildFakeTwinViewer } from './fakeTwinViewer';

export const THREE_D_TEST_PROJECT = 'three-d-test-project';
export const PLATFORM_MODEL: TwinModelReference = { modelId: 11, revisionId: 111 };
export const UTILITIES_MODEL: TwinModelReference = { modelId: 22, revisionId: 222 };

export function makeTwinSceneModel(reference: TwinModelReference = PLATFORM_MODEL): TwinSceneModel {
  return {
    ...reference,
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

export function makeTwinScene(overrides: Partial<TwinScene> = {}): TwinScene {
  return {
    key: 'scene:platform',
    instanceId: { space: 'scene', externalId: 'platform' },
    name: 'Offshore platform',
    models: [makeTwinSceneModel()],
    ...overrides,
  };
}

export function makeTwinSceneAsset(overrides: Partial<TwinSceneAsset> = {}): TwinSceneAsset {
  return {
    assetKey: 'asset-instance-space:FLOC-100',
    name: 'Cooling Water Pump',
    description: 'North process cooling system',
    metadata: [],
    nodeId: 60,
    treeIndex: 100,
    subtreeSize: 10,
    mappedNodeCount: 1,
    revisionId: PLATFORM_MODEL.revisionId,
    ...overrides,
  };
}

export function makeThreeDClient(
  viewer: TwinViewerPort = buildFakeTwinViewer(),
  overrides: Partial<ThreeDContextType> = {},
): ThreeDContextType {
  return {
    project: THREE_D_TEST_PROJECT,
    views: { retrieve: vi.fn(() => Promise.resolve({ items: [] })) },
    instances: {
      list: vi.fn(() => Promise.resolve({ items: [] })),
      query: vi.fn(() => Promise.resolve({ items: {} })),
      retrieve: vi.fn(() => Promise.resolve({ items: [] })),
    },
    revisions3D: { retrieve3DNodes: vi.fn(() => Promise.resolve([])) },
    assetMappings3D: {
      list: vi.fn(() => ({ autoPagingToArray: () => Promise.resolve([]) })),
    },
    createViewer: vi.fn(() => Promise.resolve(viewer)),
    frames: { request: vi.fn(() => 1), cancel: vi.fn() },
    ...overrides,
  };
}
