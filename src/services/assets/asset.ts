import type { AggregationResponse, FilterDefinition, ViewDefinition } from '@cognite/sdk';

import { MODEL } from '../../config/model';
import {
  ASSET_LIST_PROPERTIES,
  ASSET_QUERY_LIMIT,
  ASSET_PLANT_GROUP_LIMIT,
  ASSET_SEARCH_LIMIT,
  ASSET_SEARCH_PROPERTIES,
} from '../../constants/assets';
import { COUNT_PROPERTY, INSTANCE_TYPE_NODE } from '../../constants/cdfApi';
import { getRequestLimit, toLimitedList } from '../../lib/limitedList';
import { AssetListPropertiesSchema } from '../../schemas/asset';
import type { AssetListItem, AssetPage } from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';

import {
  findAssetPassportView,
  getNodeViewProperties,
  isNodeInstance,
  toViewPropertyPath,
  toViewReference,
  type NodeInstance,
} from './viewHelpers';

export interface AssetService {
  listAssets(cursor?: string, pageSize?: number, plantName?: string): Promise<AssetPage>;
  searchAssets(searchText: string, plantName?: string): Promise<AssetPage>;
  listPlantNames(): Promise<string[]>;
}

class CdfAssetService implements AssetService {
  constructor(private readonly client: AssetContextType) {}

  listAssets = async (
    cursor?: string,
    pageSize: number = ASSET_QUERY_LIMIT,
    plantName?: string,
  ): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);
    const viewReference = toViewReference(assetView);

    const response = await this.client.instances.query({
      ...(cursor ? { cursors: { assets: cursor } } : {}),
      with: {
        assets: {
          nodes: {
            filter: plantName
              ? { and: [{ hasData: [viewReference] }, matchPlant(assetView, plantName)] }
              : { hasData: [viewReference] },
          },
          limit: pageSize,
        },
      },
      select: {
        assets: {
          sources: [{ source: viewReference, properties: [...ASSET_LIST_PROPERTIES] }],
        },
      },
    });

    const items = (response.items.assets ?? [])
      .filter(isNodeInstance)
      .map((node) => toAssetListItem(node, assetView));

    const nextCursor = response.nextCursor.assets ?? null;

    return { items, nextCursor, hasMore: nextCursor !== null };
  };

  searchAssets = async (searchText: string, plantName?: string): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    const response = await this.client.instances.search({
      view: toViewReference(assetView),
      query: searchText,
      instanceType: INSTANCE_TYPE_NODE,
      properties: [...ASSET_SEARCH_PROPERTIES],
      ...(plantName ? { filter: matchPlant(assetView, plantName) } : {}),
      limit: getRequestLimit(ASSET_SEARCH_LIMIT),
    });

    const matches = response.items
      .filter(isNodeInstance)
      .map((node) => toAssetListItem(node, assetView));

    return { ...toLimitedList(matches, ASSET_SEARCH_LIMIT), nextCursor: null };
  };

  listPlantNames = async (): Promise<string[]> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    const response = await this.client.instances.aggregate({
      view: toViewReference(assetView),
      instanceType: INSTANCE_TYPE_NODE,
      groupBy: [MODEL.properties.asset.plantName],
      aggregates: [{ count: { property: COUNT_PROPERTY } }],
      limit: ASSET_PLANT_GROUP_LIMIT,
    });

    return readPlantNames(response);
  };
}

export function createAssetService(client: AssetContextType): AssetService {
  return new CdfAssetService(client);
}

function toAssetListItem(node: NodeInstance, assetView: ViewDefinition): AssetListItem {
  return {
    space: node.space,
    externalId: node.externalId,
    ...AssetListPropertiesSchema.parse(getNodeViewProperties(node, assetView) ?? {}),
  };
}

function matchPlant(assetView: ViewDefinition, plantName: string): FilterDefinition {
  return {
    equals: {
      property: toViewPropertyPath(assetView, MODEL.properties.asset.plantName),
      value: plantName,
    },
  };
}

function readPlantNames(response: AggregationResponse): string[] {
  return response.items.flatMap((item) => {
    const plantName = item.group?.[MODEL.properties.asset.plantName];

    return typeof plantName === 'string' && plantName.trim() ? [plantName] : [];
  });
}
