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
import type { AssetIdentifier, AssetListItem, AssetPage } from '../../types/asset';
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
  listRootAssets(cursor?: string, pageSize?: number, plantName?: string): Promise<AssetPage>;
  listChildAssets(parent: AssetIdentifier, cursor?: string, pageSize?: number): Promise<AssetPage>;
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

    return this.queryAssetPage(assetView, plantFilters(assetView, plantName), cursor, pageSize);
  };

  listRootAssets = async (
    cursor?: string,
    pageSize: number = ASSET_QUERY_LIMIT,
    plantName?: string,
  ): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    const rootFilters: FilterDefinition[] = hasParentProperty(assetView)
      ? [{ not: { exists: { property: toParentPath(assetView) } } }]
      : [];

    return this.queryAssetPage(
      assetView,
      [...rootFilters, ...plantFilters(assetView, plantName)],
      cursor,
      pageSize,
    );
  };

  listChildAssets = async (
    parent: AssetIdentifier,
    cursor?: string,
    pageSize: number = ASSET_QUERY_LIMIT,
  ): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    if (!hasParentProperty(assetView)) return NO_ASSET_PAGE;

    const parentFilter: FilterDefinition = {
      equals: {
        property: toParentPath(assetView),
        value: { space: parent.space, externalId: parent.externalId },
      },
    };

    return this.queryAssetPage(assetView, [parentFilter], cursor, pageSize);
  };

  private queryAssetPage = async (
    assetView: ViewDefinition,
    filters: FilterDefinition[],
    cursor: string | undefined,
    pageSize: number,
  ): Promise<AssetPage> => {
    const viewReference = toViewReference(assetView);
    const hasData: FilterDefinition = { hasData: [viewReference] };

    const response = await this.client.instances.query({
      ...(cursor ? { cursors: { assets: cursor } } : {}),
      with: {
        assets: {
          nodes: { filter: filters.length > 0 ? { and: [hasData, ...filters] } : hasData },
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

const NO_ASSET_PAGE: AssetPage = { items: [], nextCursor: null, hasMore: false };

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

function hasParentProperty(assetView: ViewDefinition): boolean {
  return MODEL.properties.asset.parent in assetView.properties;
}

function toParentPath(assetView: ViewDefinition): [string, string, string] {
  return toViewPropertyPath(assetView, MODEL.properties.asset.parent);
}

function plantFilters(assetView: ViewDefinition, plantName?: string): FilterDefinition[] {
  return plantName ? [matchPlant(assetView, plantName)] : [];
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
