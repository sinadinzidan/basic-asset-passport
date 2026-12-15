import { NODE_EXTERNAL_ID_PROPERTY } from '../constants/cdfApi';
import { FUNCTIONAL_LOCATION_LABEL } from '../constants/labels';
import type { AssetIdentifier, AssetInstanceDetails } from '../types/asset';
import type { PropertyDisplay } from '../types/property';

export function getPropertyValue(
  instance: AssetInstanceDetails | undefined,
  identifier: string,
): string | undefined {
  return instance?.properties.find((property) => property.identifier === identifier)?.value;
}

export function getAssetFacts(
  asset: AssetIdentifier,
  details: AssetInstanceDetails | undefined,
  identifiers: readonly string[],
): PropertyDisplay[] {
  return [
    {
      identifier: NODE_EXTERNAL_ID_PROPERTY,
      label: FUNCTIONAL_LOCATION_LABEL,
      value: asset.externalId,
    },
    ...identifiers.flatMap(
      (identifier) =>
        details?.properties.filter((property) => property.identifier === identifier) ?? [],
    ),
  ];
}
