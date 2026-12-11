import { describe, expect, it } from 'vitest';

import type { TwinSceneAsset } from '../../../types/scene';
import { resolveSceneAsset } from '../resolveSceneAsset';

describe(resolveSceneAsset.name, () => {
  it('matches the scene asset that has the same instance id', () => {
    // Arrange
    const assets = [
      buildAsset({ assetKey: 'sp:P-102', name: 'Other pump' }),
      buildAsset({ assetKey: 'sp:P-101', name: 'Feed pump' }),
    ];

    // Act
    const match = resolveSceneAsset(assets, { space: 'sp', externalId: 'P-101', name: 'Other' });

    // Assert
    expect(match?.assetKey).toBe('sp:P-101');
  });

  it('prefers the instance id over a name that matches another asset', () => {
    const assets = [
      buildAsset({ assetKey: 'cdm:A', name: 'Feed pump' }),
      buildAsset({ assetKey: 'sp:P-101', name: 'Different' }),
    ];

    const match = resolveSceneAsset(assets, {
      space: 'sp',
      externalId: 'P-101',
      name: 'Feed pump',
    });

    expect(match?.assetKey).toBe('sp:P-101');
  });

  it('matches by name, ignoring case and separators', () => {
    const assets = [buildAsset({ assetKey: 'cdm:A', name: 'P-101 Feed Pump' })];

    const match = resolveSceneAsset(assets, {
      space: 'sp',
      externalId: 'x',
      name: 'p101 feed_pump',
    });

    expect(match?.assetKey).toBe('cdm:A');
  });

  it('matches the tag of the asset against the name of the scene asset', () => {
    const assets = [buildAsset({ assetKey: 'cdm:A', name: 'vph-23-pa-001' })];

    const match = resolveSceneAsset(assets, { space: 'sp', externalId: 'VPH 23 PA 001' });

    expect(match?.assetKey).toBe('cdm:A');
  });

  it('matches the tag of the asset against a tag of the scene asset', () => {
    const assets = [
      buildAsset({
        assetKey: 'cdm:A',
        name: 'Feed pump',
        metadata: [{ key: 'Tags', value: 'T-1, VPH-23-PA-001' }],
      }),
    ];

    const match = resolveSceneAsset(assets, { space: 'sp', externalId: 'vph23pa001' });

    expect(match?.assetKey).toBe('cdm:A');
  });

  it('takes the asset with the largest mapped part when several match by name', () => {
    const assets = [
      buildAsset({ assetKey: 'cdm:small', name: 'Pump', subtreeSize: 2 }),
      buildAsset({ assetKey: 'cdm:large', name: 'Pump', subtreeSize: 40 }),
    ];

    const match = resolveSceneAsset(assets, { space: 'sp', externalId: 'x', name: 'pump' });

    expect(match?.assetKey).toBe('cdm:large');
  });

  it('finds nothing when no id, name or tag matches', () => {
    const assets = [buildAsset({ assetKey: 'cdm:A', name: 'Feed pump' })];

    expect(
      resolveSceneAsset(assets, { space: 'sp', externalId: 'P-9', name: 'Compressor' }),
    ).toBeUndefined();
  });

  it('does not match an empty name or tag', () => {
    const assets = [buildAsset({ assetKey: 'cdm:A', name: '---' })];

    expect(resolveSceneAsset(assets, { space: 'sp', externalId: '...', name: '' })).toBeUndefined();
  });

  it('finds nothing in a scene without assets', () => {
    expect(resolveSceneAsset([], { space: 'sp', externalId: 'P-101' })).toBeUndefined();
  });
});

type AssetOverrides = Partial<TwinSceneAsset> & { assetKey: string; name: string };

function buildAsset(overrides: AssetOverrides): TwinSceneAsset {
  return {
    metadata: [],
    nodeId: 1,
    treeIndex: 1,
    subtreeSize: 1,
    mappedNodeCount: 1,
    revisionId: 1,
    ...overrides,
  };
}
