import type { z } from 'zod';

import { SCENE_MODEL } from '../../config/scene';
import { SCENE } from '../../constants/threeD';
import type { ScenePropertiesSchema, SceneRevisionPropertiesSchema } from '../../schemas/twin';
import type {
  TwinNodeSelection,
  TwinScene,
  TwinSceneAsset,
  TwinSceneCamera,
  TwinSceneContext,
  TwinSceneModel,
} from '../../types/scene';
import type { TwinHoverTarget } from '../../types/twin';

import { findAssetForTreeIndex } from './twinRules';

type SceneProperties = z.infer<typeof ScenePropertiesSchema>;
type SceneRevisionProperties = z.infer<typeof SceneRevisionPropertiesSchema>;

export const readSceneModelId = (externalId: string): number | undefined => {
  const digits = externalId.startsWith(SCENE_MODEL.coreModelExternalIdPrefix)
    ? externalId.slice(SCENE_MODEL.coreModelExternalIdPrefix.length)
    : externalId;

  const modelId = Number(digits);

  return digits !== '' && Number.isSafeInteger(modelId) && modelId > 0 ? modelId : undefined;
};

const toScale = (value: number): number => (value === 0 ? SCENE.UNIT_SCALE : value);

export const toSceneModel = (
  modelExternalId: string,
  properties: SceneRevisionProperties,
): TwinSceneModel | undefined => {
  const modelId = readSceneModelId(modelExternalId);

  if (modelId === undefined) {
    return undefined;
  }

  return {
    modelId,
    revisionId: properties.revisionId,
    transform: {
      translation: {
        x: properties.translationX,
        y: properties.translationY,
        z: properties.translationZ,
      },
      rotation: {
        x: properties.eulerRotationX,
        y: properties.eulerRotationY,
        z: properties.eulerRotationZ,
      },
      scale: {
        x: toScale(properties.scaleX),
        y: toScale(properties.scaleY),
        z: toScale(properties.scaleZ),
      },
    },
  };
};

export const toSceneCamera = (properties: SceneProperties): TwinSceneCamera | undefined => {
  const position = {
    x: properties.cameraTranslationX,
    y: properties.cameraTranslationY,
    z: properties.cameraTranslationZ,
  };

  const rotation = {
    x: properties.cameraEulerRotationX,
    y: properties.cameraEulerRotationY,
    z: properties.cameraEulerRotationZ,
  };

  const { cameraTargetX, cameraTargetY, cameraTargetZ } = properties;

  const target =
    cameraTargetX === undefined || cameraTargetY === undefined || cameraTargetZ === undefined
      ? undefined
      : { x: cameraTargetX, y: cameraTargetY, z: cameraTargetZ };

  const isUnset =
    target === undefined &&
    [...Object.values(position), ...Object.values(rotation)].every((value) => value === 0);

  return isUnset ? undefined : { position, rotation, target };
};

export const sortScenesByName = (scenes: TwinScene[]): TwinScene[] =>
  [...scenes].sort((first, second) =>
    first.name.localeCompare(second.name, undefined, { sensitivity: 'base' }),
  );

export const chooseScene = (
  scenes: TwinScene[],
  savedKey: string | undefined,
): TwinScene | undefined => scenes.find((scene) => scene.key === savedKey) ?? scenes[0];

const isInRevision =
  (revisionId: number) =>
  (item: { revisionId: number }): boolean =>
    item.revisionId === revisionId;

export const findSceneAsset = (
  { assets, mappings }: TwinSceneContext,
  revisionId: number,
  treeIndex: number,
): TwinSceneAsset | undefined =>
  findAssetForTreeIndex(
    assets.filter(isInRevision(revisionId)),
    mappings.filter(isInRevision(revisionId)),
    treeIndex,
  );

export const findSceneHoverTarget = (
  context: TwinSceneContext,
  revisionId: number,
  treeIndex: number,
): TwinHoverTarget | undefined => {
  const asset = findSceneAsset(context, revisionId, treeIndex);

  return asset
    ? { revisionId, from: asset.treeIndex, count: asset.subtreeSize, label: asset.name }
    : undefined;
};

export const findSelectedAsset = (
  assets: TwinSceneAsset[],
  revisionId: number | undefined,
  nodeId: number | undefined,
): TwinSceneAsset | undefined =>
  nodeId === undefined
    ? undefined
    : assets.find(
        (asset) =>
          asset.nodeId === nodeId && (revisionId === undefined || asset.revisionId === revisionId),
      );

export const toNodeSelection = (
  asset: TwinSceneAsset | undefined,
): TwinNodeSelection | undefined =>
  asset ? { revisionId: asset.revisionId, nodeId: asset.nodeId } : undefined;

export const getSceneAssetKey = (asset: TwinSceneAsset): string =>
  `${asset.revisionId}:${asset.assetKey}`;
