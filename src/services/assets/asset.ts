import type {
  AggregationResponse,
  FilterDefinition,
  NodeOrEdge,
  ViewDefinition,
} from '@cognite/sdk';

import { MODEL } from '../../config/model';
import {
  ASSET_LABEL_SCAN_MAX_PAGES,
  ASSET_LIST_PROPERTIES,
  ASSET_QUERY_LIMIT,
  ASSET_REFERENCE_BATCH_SIZE,
  ASSET_PLANT_GROUP_LIMIT,
  ASSET_SEARCH_LIMIT,
  ASSET_SEARCH_PROPERTIES,
  ASSET_TREE_MAX_DEPTH,
} from '../../constants/assets';
import { COUNT_PROPERTY, INSTANCE_TYPE_NODE, SINGLE_ROW_LIMIT } from '../../constants/cdfApi';
import { isHighCriticality } from '../../lib/assetCriticality';
import { compactTag } from '../../lib/compactTag';
import { inBatches } from '../../lib/inBatches';
import { getInstanceKey } from '../../lib/instanceKey';
import { getRequestLimit, toLimitedList } from '../../lib/limitedList';
import {
  AssetChildCountGroupSchema,
  AssetIdentifierSchema,
  AssetListPropertiesSchema,
  AssetPlantGroupSchema,
} from '../../schemas/asset';
import { listOfKnown } from '../../schemas/list';
import type {
  AssetBranchItem,
  AssetIdentifier,
  AssetListItem,
  AssetPage,
  AssetPageOptions,
  RootAssetPageOptions,
} from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';

import { matchAssetRelation, matchNode, toAssetReference } from './assetFilter';
import {
  findAssetPassportView,
  getNodeViewProperties,
  isNodeInstance,
  toViewPropertyPath,
  toViewReference,
  type NodeInstance,
} from './viewHelpers';

export interface AssetService {
  listAssets(options?: AssetPageOptions): Promise<AssetPage>;
  findTreeTop(plantName?: string): Promise<AssetIdentifier | null>;
  listRootAssets(options?: RootAssetPageOptions): Promise<AssetPage>;
  listChildAssets(parent: AssetIdentifier, cursor?: string, pageSize?: number): Promise<AssetPage>;
  searchAssets(searchText: string, plantName?: string): Promise<AssetPage>;
  listPlantNames(): Promise<string[]>;
  listAssetBranches(
    assets: AssetIdentifier[],
    labels?: string[],
    plantName?: string,
  ): Promise<AssetBranchItem[]>;
  listHighCriticalityAssets(
    assets: AssetIdentifier[],
    labels?: string[],
    plantName?: string,
  ): Promise<AssetListItem[]>;
}

class CdfAssetService implements AssetService {
  constructor(private readonly client: AssetContextType) {}

  listAssets = async ({
    cursor,
    pageSize = ASSET_QUERY_LIMIT,
    plantName,
  }: AssetPageOptions = {}): Promise<AssetPage> => {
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

  listRootAssets = async ({
    cursor,
    pageSize = ASSET_QUERY_LIMIT,
    plantName,
    treeTop = null,
  }: RootAssetPageOptions = {}): Promise<AssetPage> => {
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
          values: items.map(toAssetReference),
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
    plantName?: string,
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
    keep(await this.readAssetsByLabel(assetView, labels, plantName));

    let pending = untriedParents();

    for (let depth = 0; pending.length > 0 && depth < ASSET_TREE_MAX_DEPTH; depth += 1) {
      pending.forEach((parent) => tried.add(getInstanceKey(parent)));
      keep(await this.readAssetsByReference(assetView, pending));
      pending = untriedParents();
    }

    return [...found.values()];
  };

  listHighCriticalityAssets = async (
    assets: AssetIdentifier[],
    labels: string[] = [],
    plantName?: string,
  ): Promise<AssetListItem[]> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);
    const byReference = await this.readAssetsByReference(assetView, uniqueAssets(assets));
    const byLabel = await this.readAssetsByLabel(assetView, labels, plantName);

    return uniqueAssets([...byReference, ...byLabel]).filter(({ abcIndicatorName }) =>
      isHighCriticality(abcIndicatorName),
    );
  };

  private readAssetsByReference = async (
    assetView: ViewDefinition,
    assets: AssetIdentifier[],
  ): Promise<AssetBranchItem[]> => {
    const viewReference = toViewReference(assetView);
    const items: AssetBranchItem[] = [];

    for (const batch of inBatches(assets, ASSET_REFERENCE_BATCH_SIZE)) {
      const response = await this.client.instances.query({
        with: {
          assets: {
            nodes: {
              filter: {
                and: [
                  { hasData: [viewReference] },
                  { instanceReferences: batch.map(toAssetReference) },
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
    plantName: string | undefined,
  ): Promise<AssetBranchItem[]> => {
    const wanted = new Set(labels.map(compactTag).filter(Boolean));

    if (wanted.size === 0) return [];

    const viewReference = toViewReference(assetView);
    const filters = [{ hasData: [viewReference] }, ...plantFilters(assetView, plantName)];
    const items: AssetBranchItem[] = [];
    let cursor: string | undefined;

    for (let page = 0; page < ASSET_LABEL_SCAN_MAX_PAGES; page += 1) {
      const response = await this.client.instances.query({
        ...(cursor ? { cursors: { assets: cursor } } : {}),
        with: {
          assets: {
            nodes: { filter: { and: filters } },
            limit: ASSET_REFERENCE_BATCH_SIZE,
          },
        },
        select: {
          assets: {
            sources: [{ source: viewReference, properties: branchProperties(assetView) }],
          },
        },
      });

      items.push(
        ...toBranchItems(response.items.assets ?? [], assetView).filter(
          ({ name, externalId }) =>
            wanted.has(compactTag(externalId)) || wanted.has(compactTag(name ?? '')),
        ),
      );

      cursor = response.nextCursor.assets ?? undefined;

      if (!cursor) break;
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
          limit: SINGLE_ROW_LIMIT,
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

function uniqueAssets<Asset extends AssetIdentifier>(assets: Asset[]): Asset[] {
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
  return matchAssetRelation(assetView, parent, MODEL.properties.asset.parent);
}

function readParent(node: NodeInstance, assetView: ViewDefinition): AssetIdentifier | null {
  const parent = AssetIdentifierSchema.safeParse(
    getNodeViewProperties(node, assetView)?.[MODEL.properties.asset.parent],
  );

  return parent.success ? toAssetReference(parent.data) : null;
}

function readChildCounts(response: AggregationResponse): Map<string, number> {
  return new Map(
    listOfKnown(AssetChildCountGroupSchema)
      .parse(response.items)
      .map(({ group, aggregates: [count] }) => [
        getInstanceKey(group[MODEL.properties.asset.parent]),
        count.value,
      ]),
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
  return listOfKnown(AssetPlantGroupSchema)
    .parse(response.items)
    .map(({ group }) => group[MODEL.properties.asset.plantName]);
}
