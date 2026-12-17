import { FACT_LIST_SEPARATOR, TAGS_FACT_KEY } from '../../constants/threeD';
import type { TwinSceneAsset } from '../../types/scene';

export function readSceneAssetTags(asset: Pick<TwinSceneAsset, 'metadata'>): string[] {
  return asset.metadata
    .filter((fact) => fact.key === TAGS_FACT_KEY)
    .flatMap((fact) => fact.value.split(FACT_LIST_SEPARATOR));
}
