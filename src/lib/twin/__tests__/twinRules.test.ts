import type { TwinAsset, TwinAssetMapping } from '../../../types/twin';
import {
  buildTwinAssets,
  cdfBoxSize,
  compactTag,
  findAssetForTreeIndex,
  formatDimensions,
  searchAssets,
} from '../twinRules';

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

describe(searchAssets.name, () => {
  const assets = [
    buildAsset(1, 'P-201A', 10, 5),
    buildAsset(2, 'P-201B', 20, 8),
    buildAsset(3, 'Export pumps', 30, 90, 'Pump skid'),
    buildAsset(4, 'V-101', 40, 4, 'Inlet separator'),
  ];

  it('lists every contextualized asset by name for an empty search', () => {
    const { matches, total } = searchAssets(assets, ' ');

    expect(matches.map((asset) => asset.name)).toEqual([
      'Export pumps',
      'P-201A',
      'P-201B',
      'V-101',
    ]);
    expect(total).toBe(4);
  });

  it('lists only the first ones of a long model, counting them all', () => {
    expect(searchAssets(assets, '', 2)).toEqual({ matches: [assets[2], assets[0]], total: 4 });
  });

  it('matches tags with case and separators ignored, exact names first', () => {
    expect(searchAssets(assets, 'p201a').matches.map((asset) => asset.assetKey)).toEqual(['1']);
    expect(searchAssets(assets, 'p-201').matches.map((asset) => asset.assetKey)).toEqual([
      '2',
      '1',
    ]);
  });

  it('ranks name matches before description matches', () => {
    expect(searchAssets(assets, 'pump').matches.map((asset) => asset.assetKey)).toEqual(['3']);
    expect(searchAssets(assets, 'separator').matches.map((asset) => asset.assetKey)).toEqual(['4']);
  });

  it('keeps only the first matches but counts them all', () => {
    const { matches, total } = searchAssets(assets, 'p', 1);

    expect(matches).toHaveLength(1);
    expect(total).toBe(4);
  });
});

describe(formatDimensions.name, () => {
  it('formats width, depth and height in metres', () => {
    expect(formatDimensions({ x: 12.44, y: 8, z: 21.66 })).toBe('12.4 × 8.0 × 21.7 m');
  });
});

describe(cdfBoxSize.name, () => {
  it('measures each axis of a CDF box', () => {
    expect(cdfBoxSize({ min: [1, 2, 3], max: [4, 8, 13] })).toEqual({ x: 3, y: 6, z: 10 });
  });

  it('returns nothing for a malformed box', () => {
    expect(cdfBoxSize({ min: [1, 2], max: [4, 8] })).toBeUndefined();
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
