import { describe, expect, it } from 'vitest';

import { makeAssetListItem } from '../../__mocks__/assets';
import type { AssetBranchItem, AssetIdentifier } from '../../types/asset';
import { buildAssetForest, searchAssetBranches } from '../assetForest';

const SPACE = 'instances';
const SITE = branch('SITE', 'Site', null);
const UNIT_B = branch('UNIT-B', 'Unit B', SITE);
const UNIT_A = branch('UNIT-A', 'Unit A', SITE);
const PUMP = branch('PUMP-1', 'Pump 1', UNIT_A);
const LOOSE = branch('LOOSE', 'Loose valve', { space: SPACE, externalId: 'NOT-READ' });

describe(buildAssetForest.name, () => {
  it('starts at the assets whose parent was not read, sorted by name', () => {
    const forest = buildAssetForest([PUMP, LOOSE, UNIT_A, SITE, UNIT_B]);

    expect(forest.roots.map((asset) => asset.externalId)).toEqual(['LOOSE', 'SITE']);
  });

  it('lists the children of an asset by name, with their child counts', () => {
    const forest = buildAssetForest([PUMP, UNIT_A, SITE, UNIT_B]);

    expect(forest.childrenOf(SITE)).toEqual([
      expect.objectContaining({ externalId: 'UNIT-A', childCount: 1 }),
      expect.objectContaining({ externalId: 'UNIT-B', childCount: 0 }),
    ]);
    expect(forest.roots[0]?.childCount).toBe(2);
  });

  it('has no children for a leaf or an unknown asset', () => {
    const forest = buildAssetForest([PUMP, UNIT_A, SITE]);

    expect(forest.childrenOf(PUMP)).toEqual([]);
    expect(forest.childrenOf({ space: SPACE, externalId: 'OTHER' })).toEqual([]);
  });

  it('sorts assets without a name by their external ID', () => {
    const unnamed = { ...branch('AAA', null, null) };
    const forest = buildAssetForest([SITE, unnamed]);

    expect(forest.roots.map((asset) => asset.externalId)).toEqual(['AAA', 'SITE']);
  });
});

describe(searchAssetBranches.name, () => {
  it('finds the assets whose name, external ID or plant holds the text, ignoring case', () => {
    expect(searchAssetBranches([SITE, UNIT_A, PUMP], 'unit').map(toId)).toEqual(['UNIT-A']);
    expect(searchAssetBranches([SITE, UNIT_A, PUMP], 'pump-1').map(toId)).toEqual(['PUMP-1']);
    expect(searchAssetBranches([SITE, UNIT_A, PUMP], 'north').map(toId)).toEqual([
      'PUMP-1',
      'SITE',
      'UNIT-A',
    ]);
  });

  it('finds nothing for a text no asset holds', () => {
    expect(searchAssetBranches([SITE, UNIT_A], 'boiler')).toEqual([]);
  });
});

function branch(
  externalId: string,
  name: string | null,
  parent: AssetIdentifier | null,
): AssetBranchItem {
  return {
    ...makeAssetListItem({ space: SPACE, externalId, name }),
    parent: parent ? { space: parent.space, externalId: parent.externalId } : null,
  };
}

function toId(asset: AssetIdentifier): string {
  return asset.externalId;
}
