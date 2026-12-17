import { describe, expect, it } from 'vitest';

import { matchAssetInList, matchAssetRelation, matchNode, toAssetReference } from '../assetFilter';

const view = { space: 'sp-model', externalId: 'Note', version: 'v1' };
const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };

describe(matchAssetRelation.name, () => {
  it('matches the nodes whose asset relation is the asset', () => {
    expect(matchAssetRelation(view, assetIdentifier)).toEqual({
      equals: {
        property: ['sp-model', 'Note/v1', 'asset'],
        value: { space: 'asset-space', externalId: 'FLOC-1' },
      },
    });
  });

  it('passes on only the identity of the asset', () => {
    const asset = { ...assetIdentifier, name: 'Pump' };

    expect(matchAssetRelation(view, asset)).toEqual(matchAssetRelation(view, assetIdentifier));
  });

  it('matches another relation property when one is given', () => {
    expect(matchAssetRelation(view, assetIdentifier, 'parent')).toEqual({
      equals: {
        property: ['sp-model', 'Note/v1', 'parent'],
        value: { space: 'asset-space', externalId: 'FLOC-1' },
      },
    });
  });
});

describe(matchAssetInList.name, () => {
  it('matches the nodes whose relation list holds the asset', () => {
    expect(matchAssetInList(view, 'assets', assetIdentifier)).toEqual({
      containsAny: {
        property: ['sp-model', 'Note/v1', 'assets'],
        values: [{ space: 'asset-space', externalId: 'FLOC-1' }],
      },
    });
  });
});

describe(matchNode.name, () => {
  it('matches the node by its space and external id', () => {
    expect(matchNode(assetIdentifier)).toEqual([
      { equals: { property: ['node', 'space'], value: 'asset-space' } },
      { equals: { property: ['node', 'externalId'], value: 'FLOC-1' } },
    ]);
  });
});

describe(toAssetReference.name, () => {
  it('keeps only the space and external id', () => {
    const asset = { ...assetIdentifier, name: 'Pump' };

    expect(toAssetReference(asset)).toEqual(assetIdentifier);
  });
});
