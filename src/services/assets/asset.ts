import type {
  AggregationResponse,
  FilterDefinition,
  NodeOrEdge,
  ViewDefinition,
} from '@cognite/sdk';

import { MODEL } from '../../config/model';
import {
  ASSET_LIST_PROPERTIES,
  ASSET_QUERY_LIMIT,
  ASSET_REFERENCE_BATCH_SIZE,
  ASSET_PLANT_GROUP_LIMIT,
  ASSET_SEARCH_LIMIT,
  ASSET_SEARCH_PROPERTIES,
  ASSET_TREE_MAX_DEPTH,
  SINGLE_ASSET_LIMIT,
} from '../../constants/assets';
import {
  COUNT_PROPERTY,
  INSTANCE_TYPE_NODE,
  NODE_EXTERNAL_ID_PROPERTY,
  NODE_SPACE_PROPERTY,
} from '../../constants/cdfApi';
import { getInstanceKey } from '../../lib/instanceKey';
import { getRequestLimit, toLimitedList } from '../../lib/limitedList';
import { AssetIdentifierSchema, AssetListPropertiesSchema } from '../../schemas/asset';
import type { AssetBranchItem, AssetIdentifier, AssetListItem, AssetPage } from '../../types/asset';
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
  findTreeTop(plantName?: string): Promise<AssetIdentifier | null>;
  listRootAssets(
    cursor?: string,
    pageSize?: number,
    plantName?: string,
    treeTop?: AssetIdentifier | null,
  ): Promise<AssetPage>;
  listChildAssets(parent: AssetIdentifier, cursor?: string, pageSize?: number): Promise<AssetPage>;
  searchAssets(searchText: string, plantName?: string): Promise<AssetPage>;
  listPlantNames(): Promise<string[]>;
  listAssetBranches(assets: AssetIdentifier[], labels?: string[]): Promise<AssetBranchItem[]>;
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

  findTreeTop = async (plantName?: string): Promise<AssetIdentifier | null> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    if (!hasParentProperty(assetView)) return null;

    const plant = plantFilters(assetView, plantName);
    const [root] = await this.readAssetNodes(assetView, [matchNoParent(assetView), ...plant]);

    if (root) return null;

    let [current] = await this.readAssetNodes(assetView, plant);

    for (let depth = 0; current && depth < ASSET_TREE_MAX_DEPTH; depth += 1) {
      const parent = readParent(current, assetView);

      if (!parent) return null;

      const [parentNode] = await this.readAssetNodes(assetView, [...plant, ...matchNode(parent)]);

      if (!parentNode) return parent;

      current = parentNode;
    }

    return current ? readParent(current, assetView) : null;
  };

  listRootAssets = async (
    cursor?: string,
    pageSize: number = ASSET_QUERY_LIMIT,
    plantName?: string,
    treeTop: AssetIdentifier | null = null,
  ): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    const rootFilters: FilterDefinition[] = hasParentProperty(assetView)
      ? [treeTop ? matchParent(assetView, treeTop) : matchNoParent(assetView)]
      : [];

    return this.queryAssetPage(
      assetView,
      [...rootFilters, ...plantFilters(assetView, plantName)],
      cursor,
      pageSize,
      hasParentProperty(assetView),
    );
  };

  listChildAssets = async (
    parent: AssetIdentifier,
    cursor?: string,
    pageSize: number = ASSET_QUERY_LIMIT,
  ): Promise<AssetPage> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    if (!hasParentProperty(assetView)) return NO_ASSET_PAGE;

    return this.queryAssetPage(assetView, [matchParent(assetView, parent)], cursor, pageSize, true);
  };

  private countChildren = async (
    assetView: ViewDefinition,
    items: AssetListItem[],
  ): Promise<AssetListItem[]> => {
    if (items.length === 0) return items;

    const response = await this.client.instances.aggregate({
      view: toViewReference(assetView),
      instanceType: INSTANCE_TYPE_NODE,
      groupBy: [MODEL.properties.asset.parent],
      aggregates: [{ count: { property: COUNT_PROPERTY } }],
      filter: {
        in: {
          property: toParentPath(assetView),
          values: items.map(({ space, externalId }) => ({ space, externalId })),
        },
      },
      limit: items.length,
    });

    const counts = readChildCounts(response);

    return items.map((item) => ({ ...item, childCount: counts.get(getInstanceKey(item)) ?? 0 }));
  };

  listAssetBranches = async (
    assets: AssetIdentifier[],
    labels: string[] = [],
  ): Promise<AssetBranchItem[]> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);
    const found = new Map<string, AssetBranchItem>();
    const tried = new Set(assets.map(getInstanceKey));

    function keep(items: AssetBranchItem[]): void {
      items.forEach((item) => found.set(getInstanceKey(item), item));
    }

    function untriedParents(): AssetIdentifier[] {
      return uniqueAssets(
        [...found.values()].flatMap(({ parent }) =>
          parent && !tried.has(getInstanceKey(parent)) ? [parent] : [],
        ),
      );
    }

    keep(await this.readAssetsByReference(assetView, uniqueAssets(assets)));
    keep(await this.readAssetsByLabel(assetView, [...new Set(labels)]));

    let pending = untriedParents();

    for (let depth = 0; pending.length > 0 && depth < ASSET_TREE_MAX_DEPTH; depth += 1) {
      pending.forEach((parent) => tried.add(getInstanceKey(parent)));
      keep(await this.readAssetsByReference(assetView, pending));
      pending = untriedParents();
    }

    return [...found.values()];
  };

  private readAssetsByReference = async (
    assetView: ViewDefinition,
    assets: AssetIdentifier[],
  ): Promise<AssetBranchItem[]> => {
    const viewReference = toViewReference(assetView);
    const items: AssetBranchItem[] = [];

    for (let start = 0; start < assets.length; start += ASSET_REFERENCE_BATCH_SIZE) {
      const batch = assets.slice(start, start + ASSET_REFERENCE_BATCH_SIZE);

      const response = await this.client.instances.query({
        with: {
          assets: {
            nodes: {
              filter: {
                and: [
                  { hasData: [viewReference] },
                  {
                    instanceReferences: batch.map(({ space, externalId }) => ({
                      space,
                      externalId,
                    })),
                  },
                ],
              },
            },
            limit: batch.length,
          },
        },
        select: {
          assets: { sources: [{ source: viewReference, properties: branchProperties(assetView) }] },
        },
      });

      items.push(...toBranchItems(response.items.assets ?? [], assetView));
    }

    return items;
  };

  private readAssetsByLabel = async (
    assetView: ViewDefinition,
    labels: string[],
  ): Promise<AssetBranchItem[]> => {
    const viewReference = toViewReference(assetView);
    const namePath = toViewPropertyPath(assetView, MODEL.properties.asset.name);
    const items: AssetBranchItem[] = [];

    for (let start = 0; start < labels.length; start += ASSET_REFERENCE_BATCH_SIZE) {
      const values = labels.slice(start, start + ASSET_REFERENCE_BATCH_SIZE);
      let cursor: string | undefined;

      do {
        const response = await this.client.instances.query({
          ...(cursor ? { cursors: { assets: cursor } } : {}),
          with: {
            assets: {
              nodes: {
                filter: {
                  and: [
                    { hasData: [viewReference] },
                    {
                      or: [
                        { in: { property: namePath, values } },
                        {
                          in: { property: [INSTANCE_TYPE_NODE, NODE_EXTERNAL_ID_PROPERTY], values },
                        },
                      ],
                    },
                  ],
                },
              },
              limit: ASSET_REFERENCE_BATCH_SIZE,
            },
          },
          select: {
            assets: {
              sources: [{ source: viewReference, properties: branchProperties(assetView) }],
            },
          },
        });

        items.push(...toBranchItems(response.items.assets ?? [], assetView));
        cursor = response.nextCursor.assets ?? undefined;
      } while (cursor);
    }

    return items;
  };

  private readAssetNodes = async (
    assetView: ViewDefinition,
    filters: FilterDefinition[],
  ): Promise<NodeInstance[]> => {
    const viewReference = toViewReference(assetView);

    const response = await this.client.instances.query({
      with: {
        assets: {
          nodes: { filter: { and: [{ hasData: [viewReference] }, ...filters] } },
          limit: SINGLE_ASSET_LIMIT,
        },
      },
      select: {
        assets: {
          sources: [{ source: viewReference, properties: [MODEL.properties.asset.parent] }],
        },
      },
    });

    return (response.items.assets ?? []).filter(isNodeInstance);
  };

  private queryAssetPage = async (
    assetView: ViewDefinition,
    filters: FilterDefinition[],
    cursor: string | undefined,
    pageSize: number,
    shouldCountChildren: boolean = false,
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
    const counted = shouldCountChildren ? await this.countChildren(assetView, items) : items;

    return { items: counted, nextCursor, hasMore: nextCursor !== null };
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

function branchProperties(assetView: ViewDefinition): string[] {
  return hasParentProperty(assetView)
    ? [...ASSET_LIST_PROPERTIES, MODEL.properties.asset.parent]
    : [...ASSET_LIST_PROPERTIES];
}

function toBranchItems(nodes: NodeOrEdge[], assetView: ViewDefinition): AssetBranchItem[] {
  return nodes.filter(isNodeInstance).map((node) => ({
    ...toAssetListItem(node, assetView),
    parent: readParent(node, assetView),
  }));
}

function uniqueAssets(assets: AssetIdentifier[]): AssetIdentifier[] {
  return [...new Map(assets.map((asset) => [getInstanceKey(asset), asset])).values()];
}

function hasParentProperty(assetView: ViewDefinition): boolean {
  return MODEL.properties.asset.parent in assetView.properties;
}

function toParentPath(assetView: ViewDefinition): [string, string, string] {
  return toViewPropertyPath(assetView, MODEL.properties.asset.parent);
}

function matchNoParent(assetView: ViewDefinition): FilterDefinition {
  return { not: { exists: { property: toParentPath(assetView) } } };
}

function matchParent(assetView: ViewDefinition, parent: AssetIdentifier): FilterDefinition {
  return {
    equals: {
      property: toParentPath(assetView),
      value: { space: parent.space, externalId: parent.externalId },
    },
  };
}

function matchNode({ space, externalId }: AssetIdentifier): FilterDefinition[] {
  return [
    { equals: { property: [INSTANCE_TYPE_NODE, NODE_SPACE_PROPERTY], value: space } },
    { equals: { property: [INSTANCE_TYPE_NODE, NODE_EXTERNAL_ID_PROPERTY], value: externalId } },
  ];
}

function readParent(node: NodeInstance, assetView: ViewDefinition): AssetIdentifier | null {
  const parent = AssetIdentifierSchema.safeParse(
    getNodeViewProperties(node, assetView)?.[MODEL.properties.asset.parent],
  );

  return parent.success ? { space: parent.data.space, externalId: parent.data.externalId } : null;
}

function readChildCounts(response: AggregationResponse): Map<string, number> {
  return new Map(
    response.items.flatMap((item) => {
      const parent = AssetIdentifierSchema.safeParse(item.group?.[MODEL.properties.asset.parent]);
      const count = item.aggregates[0];

      return parent.success && count && 'value' in count && typeof count.value === 'number'
        ? [[getInstanceKey(parent.data), count.value] as const]
        : [];
    }),
  );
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
