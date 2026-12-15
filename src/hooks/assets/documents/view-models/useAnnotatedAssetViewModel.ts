import { MODEL } from '../../../../config/model';
import { getAssetFacts, getPropertyValue } from '../../../../lib/assetProperties';
import type { AssetIdentifier } from '../../../../types/asset';
import { useAssetDetails } from '../../useAssetDetails';

const SHOWN_PROPERTY_IDENTIFIERS = [
  MODEL.properties.asset.plantName,
  MODEL.properties.asset.description,
];

export function useAnnotatedAssetViewModel(asset: AssetIdentifier) {
  const { data, error, isError, isFetching, isPending, retry } = useAssetDetails(asset);

  return {
    title: getPropertyValue(data, MODEL.properties.asset.name) ?? asset.externalId,
    status: getPropertyValue(data, MODEL.properties.asset.status),
    criticality: getPropertyValue(data, MODEL.properties.asset.criticality),
    details: getAssetFacts(asset, data, SHOWN_PROPERTY_IDENTIFIERS),
    error,
    isError,
    isFetching,
    isPending,
    retry,
  };
}
