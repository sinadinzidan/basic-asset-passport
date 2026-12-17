import type { AssetListItem } from '../../types/asset';
import type { TwinSceneAsset } from '../../types/scene';
import type { CriticalityPin } from '../../types/twin';
import { compactTag } from '../compactTag';
import { getInstanceKey } from '../instanceKey';

import { pickLargestSceneAsset } from './pickLargestSceneAsset';
import { toPassportAssetReference } from './toPassportAssetReference';

type SceneAssetIndex = Map<string, TwinSceneAsset[]>;

const PIN_KEY_SEPARATOR = ':';

export function toCriticalityPins(
  sceneAssets: TwinSceneAsset[],
  registerAssets: AssetListItem[],
): CriticalityPin[] {
  const byInstance = indexSceneAssets(sceneAssets, (asset) => [asset.assetKey]);
  const byLabel = indexSceneAssets(sceneAssets, readCompactLabels);
  const pins = new Map<string, CriticalityPin>();

  for (const registerAsset of registerAssets) {
    const sceneAsset =
      pickLargestSceneAsset(byInstance.get(getInstanceKey(registerAsset)) ?? []) ??
      pickLargestSceneAsset(findByLabel(byLabel, registerAsset));

    if (!sceneAsset || registerAsset.abcIndicatorName === null) continue;

    const key = `${sceneAsset.revisionId}${PIN_KEY_SEPARATOR}${sceneAsset.nodeId}`;

    if (pins.has(key)) continue;

    pins.set(key, {
      key,
      assetKey: sceneAsset.assetKey,
      revisionId: sceneAsset.revisionId,
      nodeId: sceneAsset.nodeId,
      treeIndex: sceneAsset.treeIndex,
      name: registerAsset.name ?? sceneAsset.name,
      criticality: registerAsset.abcIndicatorName,
    });
  }

  return [...pins.values()];
}

function readCompactLabels(asset: TwinSceneAsset): string[] {
  const { name, externalId, tags } = toPassportAssetReference(asset);

  return [name, externalId, ...tags].map(compactTag).filter((label) => label !== '');
}

function indexSceneAssets(
  sceneAssets: TwinSceneAsset[],
  readKeys: (asset: TwinSceneAsset) => string[],
): SceneAssetIndex {
  const index: SceneAssetIndex = new Map();

  for (const asset of sceneAssets) {
    for (const key of new Set(readKeys(asset))) {
      index.set(key, [...(index.get(key) ?? []), asset]);
    }
  }

  return index;
}

function findByLabel(byLabel: SceneAssetIndex, registerAsset: AssetListItem): TwinSceneAsset[] {
  const labels = new Set(
    [registerAsset.name ?? '', registerAsset.externalId]
      .map(compactTag)
      .filter((label) => label !== ''),
  );

  return [...new Set([...labels].flatMap((label) => byLabel.get(label) ?? []))];
}
