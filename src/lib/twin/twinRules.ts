import { TWIN } from '../../constants/threeD';
import type { CdfBox, TwinAsset, TwinAssetMapping } from '../../types/twin';

const AXIS_COUNT = 3;

export const formatDimensions = (size: { x: number; y: number; z: number }): string =>
  `${[size.x, size.y, size.z].map((value) => value.toFixed(TWIN.DIMENSION_DECIMALS)).join(' × ')} m`;

const X_AXIS = 0;
const Y_AXIS = 1;
const Z_AXIS = 2;

export const cdfBoxSize = (box: CdfBox): { x: number; y: number; z: number } | undefined =>
  box.min.length === AXIS_COUNT && box.max.length === AXIS_COUNT
    ? {
        x: box.max[X_AXIS] - box.min[X_AXIS],
        y: box.max[Y_AXIS] - box.min[Y_AXIS],
        z: box.max[Z_AXIS] - box.min[Z_AXIS],
      }
    : undefined;

const NON_ALPHANUMERIC = /[^\dA-Z]/g;

export const compactTag = (text: string): string =>
  text.toUpperCase().replace(NON_ALPHANUMERIC, '');

export type TwinAssetRecord = {
  key: string;
  name: string;
  description?: string;
  metadata?: Record<string, string>;
};

export const buildTwinAssets = (
  mappings: TwinAssetMapping[],
  records: TwinAssetRecord[],
): TwinAsset[] => {
  const recordsById = new Map(records.map((record) => [record.key, record]));
  const mappingsByAsset = new Map<string, TwinAssetMapping[]>();

  for (const mapping of mappings) {
    mappingsByAsset.set(mapping.assetKey, [
      ...(mappingsByAsset.get(mapping.assetKey) ?? []),
      mapping,
    ]);
  }

  const assets: TwinAsset[] = [];

  for (const [assetKey, assetMappings] of mappingsByAsset) {
    const record = recordsById.get(assetKey);

    if (!record) {
      continue;
    }

    const main = assetMappings.reduce((largest, mapping) =>
      mapping.subtreeSize > largest.subtreeSize ? mapping : largest,
    );

    assets.push({
      assetKey,
      name: record.name.trim(),
      description: record.description?.trim() || undefined,
      metadata: Object.entries(record.metadata ?? {}).map(([key, value]) => ({ key, value })),
      nodeId: main.nodeId,
      treeIndex: main.treeIndex,
      subtreeSize: main.subtreeSize,
      mappedNodeCount: assetMappings.length,
    });
  }

  return assets;
};

export const findAssetForTreeIndex = <Asset extends TwinAsset>(
  assets: Asset[],
  mappings: TwinAssetMapping[],
  treeIndex: number | undefined,
): Asset | undefined => {
  if (treeIndex === undefined) {
    return undefined;
  }

  const owner = mappings
    .filter(
      (mapping) =>
        mapping.treeIndex <= treeIndex && treeIndex < mapping.treeIndex + mapping.subtreeSize,
    )
    .reduce<TwinAssetMapping | undefined>(
      (smallest, mapping) =>
        !smallest || mapping.subtreeSize < smallest.subtreeSize ? mapping : smallest,
      undefined,
    );

  return owner ? assets.find((asset) => asset.assetKey === owner.assetKey) : undefined;
};

enum AssetMatch {
  EXACT = 'EXACT',
  PREFIX = 'PREFIX',
  NAME = 'NAME',
  DESCRIPTION = 'DESCRIPTION',
}

const ASSET_MATCH_ORDER = [
  AssetMatch.EXACT,
  AssetMatch.PREFIX,
  AssetMatch.NAME,
  AssetMatch.DESCRIPTION,
];

type SearchableAsset = { name: string; description?: string; subtreeSize?: number };

const matchAsset = (
  asset: SearchableAsset,
  needle: string,
  compactNeedle: string,
): AssetMatch | undefined => {
  const name = asset.name.toLowerCase();

  if (name === needle || (compactNeedle.length > 0 && compactTag(name) === compactNeedle)) {
    return AssetMatch.EXACT;
  }

  if (name.startsWith(needle)) {
    return AssetMatch.PREFIX;
  }

  if (
    name.includes(needle) ||
    (compactNeedle.length > 0 && compactTag(name).includes(compactNeedle))
  ) {
    return AssetMatch.NAME;
  }

  return asset.description?.toLowerCase().includes(needle) ? AssetMatch.DESCRIPTION : undefined;
};

export const searchAssets = <Asset extends SearchableAsset>(
  assets: Asset[],
  search: string,
  limit: number = TWIN.ASSET_MATCH_LIMIT,
): { matches: Asset[]; total: number } => {
  const needle = search.trim().toLowerCase();

  if (needle.length === 0) {
    const byName = [...assets].sort((first, second) => first.name.localeCompare(second.name));

    return { matches: byName.slice(0, limit), total: byName.length };
  }

  const compactNeedle = compactTag(needle);

  const ranked = assets
    .map((asset) => ({ asset, match: matchAsset(asset, needle, compactNeedle) }))
    .filter((entry): entry is { asset: Asset; match: AssetMatch } => entry.match !== undefined)
    .sort(
      (first, second) =>
        ASSET_MATCH_ORDER.indexOf(first.match) - ASSET_MATCH_ORDER.indexOf(second.match) ||
        (second.asset.subtreeSize ?? 0) - (first.asset.subtreeSize ?? 0) ||
        first.asset.name.localeCompare(second.asset.name),
    );

  return { matches: ranked.slice(0, limit).map(({ asset }) => asset), total: ranked.length };
};
