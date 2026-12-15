import type { TwinAsset, TwinAssetMapping } from '../../../types/twin';
import { buildTwinAssets, compactTag, findAssetForTreeIndex } from '../twinRules';

describe(buildTwinAssets.name, () => {
  it('gives each contextualized asset its largest mapped subtree and its details', () => {
    // Arrange
    const mappings = [
      buildMapping(1, 10, 100, 5),
      buildMapping(1, 11, 200, 40),
      buildMapping(2, 12, 300, 3),
    ];
    const records = [
      { key: '1', name: ' P-201A ', description: 'Export pump A', metadata: { SITE: 'VPH' } },
      { key: '2', name: 'V-101', description: '  ' },
    ];

    // Act
    const assets = buildTwinAssets(mappings, records);

    // Assert
    expect(assets).toEqual([
      {
        assetKey: '1',
        name: 'P-201A',
        description: 'Export pump A',
        metadata: [{ key: 'SITE', value: 'VPH' }],
        nodeId: 11,
        treeIndex: 200,
        subtreeSize: 40,
        mappedNodeCount: 2,
      },
      {
        assetKey: '2',
        name: 'V-101',
        description: undefined,
        metadata: [],
        nodeId: 12,
        treeIndex: 300,
        subtreeSize: 3,
        mappedNodeCount: 1,
      },
    ]);
  });

  it('skips mappings to assets CDF did not return', () => {
    expect(buildTwinAssets([buildMapping(9, 10, 100, 5)], [])).toEqual([]);
  });
});

describe(findAssetForTreeIndex.name, () => {
  const skid = buildAsset(1, 'Pump skid', 100, 50);
  const pump = buildAsset(2, 'P-201A', 110, 10);
  const mappings = [buildMapping(1, 1, 100, 50), buildMapping(2, 2, 110, 10)];

  it('finds the smallest asset whose mapped subtree holds the part', () => {
    expect(findAssetForTreeIndex([skid, pump], mappings, 115)?.name).toBe('P-201A');
    expect(findAssetForTreeIndex([skid, pump], mappings, 130)?.name).toBe('Pump skid');
  });

  it('finds nothing outside every mapping or without a part', () => {
    expect(findAssetForTreeIndex([skid, pump], mappings, 150)).toBeUndefined();
    expect(findAssetForTreeIndex([skid, pump], mappings, undefined)).toBeUndefined();
  });
});

describe(compactTag.name, () => {
  it('upper-cases the text and drops separators', () => {
    expect(compactTag('p-101/a b')).toBe('P101AB');
  });
});

function buildMapping(
  id: number,
  nodeId: number,
  treeIndex: number,
  subtreeSize: number,
): TwinAssetMapping {
  return { assetKey: String(id), nodeId, treeIndex, subtreeSize };
}

function buildAsset(
  id: number,
  name: string,
  treeIndex: number,
  subtreeSize: number,
  description?: string,
): TwinAsset {
  return {
    assetKey: String(id),
    name,
    description,
    metadata: [],
    nodeId: id,
    treeIndex,
    subtreeSize,
    mappedNodeCount: 1,
  };
}
