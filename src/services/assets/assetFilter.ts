import type { FilterDefinition } from '@cognite/sdk';

import { MODEL } from '../../config/model';
import {
  INSTANCE_TYPE_NODE,
  NODE_EXTERNAL_ID_PROPERTY,
  NODE_SPACE_PROPERTY,
} from '../../constants/cdfApi';
import type { AssetIdentifier } from '../../types/asset';

import { toViewPropertyPath, type ViewIdentity } from './viewHelpers';

export function matchAssetRelation(
  view: ViewIdentity,
  assetIdentifier: AssetIdentifier,
  propertyIdentifier: string = MODEL.properties.assetRelation,
): FilterDefinition {
  return {
    equals: {
      property: toViewPropertyPath(view, propertyIdentifier),
      value: toAssetReference(assetIdentifier),
    },
  };
}

export function matchAssetInList(
  view: ViewIdentity,
  propertyIdentifier: string,
  assetIdentifier: AssetIdentifier,
): FilterDefinition {
  return {
    containsAny: {
      property: toViewPropertyPath(view, propertyIdentifier),
      values: [toAssetReference(assetIdentifier)],
    },
  };
}

export function matchNode({ space, externalId }: AssetIdentifier): FilterDefinition[] {
  return [
    { equals: { property: [INSTANCE_TYPE_NODE, NODE_SPACE_PROPERTY], value: space } },
    { equals: { property: [INSTANCE_TYPE_NODE, NODE_EXTERNAL_ID_PROPERTY], value: externalId } },
  ];
}

export function toAssetReference({ space, externalId }: AssetIdentifier): AssetIdentifier {
  return { space, externalId };
}
