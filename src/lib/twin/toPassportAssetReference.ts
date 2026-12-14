import { FACT_LIST_SEPARATOR, TAGS_FACT_KEY } from '../../constants/threeD';
import type { PassportAssetReference } from '../../types/passportAsset';
import type { TwinSceneAsset } from '../../types/scene';

const INSTANCE_KEY_SEPARATOR = ':';

export function toPassportAssetReference(asset: TwinSceneAsset): PassportAssetReference {
  const separatorIndex = asset.assetKey.indexOf(INSTANCE_KEY_SEPARATOR);

  return {
    space: asset.assetKey.slice(0, separatorIndex),
    externalId: asset.assetKey.slice(separatorIndex + INSTANCE_KEY_SEPARATOR.length),
    name: asset.name,
    tags: asset.metadata
      .filter((fact) => fact.key === TAGS_FACT_KEY)
      .flatMap((fact) => fact.value.split(FACT_LIST_SEPARATOR)),
  };
}
