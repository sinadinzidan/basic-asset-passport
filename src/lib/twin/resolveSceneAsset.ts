import { FACT_LIST_SEPARATOR, TAGS_FACT_KEY } from '../../constants/threeD';
import type { TwinSceneAsset } from '../../types/scene';
import { getInstanceKey } from '../instanceKey';

import { compactTag } from './twinRules';

type AssetReference = { space: string; externalId: string; name?: string | null };

function readSceneAssetNames(asset: TwinSceneAsset): string[] {
  const tags = asset.metadata
    .filter((fact) => fact.key === TAGS_FACT_KEY)
    .flatMap((fact) => fact.value.split(FACT_LIST_SEPARATOR));

  return [asset.name, ...tags].map(compactTag).filter((name) => name !== '');
}

function pickLargest(assets: TwinSceneAsset[]): TwinSceneAsset | undefined {
  return assets.reduce<TwinSceneAsset | undefined>(
    (largest, asset) => (!largest || asset.subtreeSize > largest.subtreeSize ? asset : largest),
    undefined,
  );
}

export function resolveSceneAsset(
  assets: TwinSceneAsset[],
  reference: AssetReference,
): TwinSceneAsset | undefined {
  const key = getInstanceKey(reference);
  const sameInstance = pickLargest(assets.filter((asset) => asset.assetKey === key));

  if (sameInstance) return sameInstance;

  const wanted = [reference.name ?? '', reference.externalId]
    .map(compactTag)
    .filter((name) => name !== '');

  return pickLargest(
    assets.filter((asset) => readSceneAssetNames(asset).some((name) => wanted.includes(name))),
  );
}
