import type { TwinAsset, TwinAssetMapping, TwinModelReference } from './twin';

export type TwinVector = { x: number; y: number; z: number };

export type TwinTransform = { translation: TwinVector; rotation: TwinVector; scale: TwinVector };

export type TwinSceneModel = TwinModelReference & { transform: TwinTransform };

export type TwinSceneCamera = { position: TwinVector; rotation: TwinVector; target?: TwinVector };

export type TwinScene = {
  key: string;
  instanceId: { space: string; externalId: string };
  name: string;
  models: TwinSceneModel[];
  camera?: TwinSceneCamera;
};

export type TwinSceneAsset = TwinAsset & { revisionId: number };

type TwinSceneMapping = TwinAssetMapping & { revisionId: number };

export type TwinSceneContext = { assets: TwinSceneAsset[]; mappings: TwinSceneMapping[] };

export type TwinNodeSelection = { revisionId: number; nodeId: number };

export type TwinTreeIndexLocation = { revisionId: number; treeIndex: number };

export type TwinSceneContent = Pick<TwinScene, 'models' | 'camera'>;

export type SceneAssetKeys = {
  sceneKey?: string;
  assetKeys: string[];
  labels: string[];
  isPending: boolean;
};
