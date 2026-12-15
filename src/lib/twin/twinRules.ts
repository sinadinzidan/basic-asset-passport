import type { TwinAsset, TwinAssetMapping } from '../../types/twin';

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
