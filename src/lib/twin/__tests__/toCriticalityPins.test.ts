import { describe, expect, it } from 'vitest';

import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import type { AssetListItem } from '../../../types/asset';
import { toCriticalityPins } from '../toCriticalityPins';

const HIGH = 'A - High criticality';

describe(toCriticalityPins.name, () => {
  it('pins the scene asset that is the same instance as the register asset', () => {
    // Arrange
    const sceneAsset = makeTwinSceneAsset({
      assetKey: 'reg:FLOC-1',
      name: 'Scene pump',
      nodeId: 61,
      treeIndex: 110,
      revisionId: 111,
    });

    // Act
    const pins = toCriticalityPins(
      [sceneAsset],
      [buildRegisterAsset({ externalId: 'FLOC-1', name: 'Feed pump' })],
    );

    // Assert
    expect(pins).toEqual([
      {
        key: '111:61',
        assetKey: 'reg:FLOC-1',
        revisionId: 111,
        nodeId: 61,
        treeIndex: 110,
        name: 'Feed pump',
        criticality: HIGH,
      },
    ]);
  });

  it('matches by name, external ID or tag, ignoring case and punctuation', () => {
    const byName = makeTwinSceneAsset({ assetKey: 'cdm:1', name: 'p-101 feed', nodeId: 1 });
    const byExternalId = makeTwinSceneAsset({ assetKey: 'cdm:V_200', name: 'Vessel', nodeId: 2 });
    const byTag = makeTwinSceneAsset({
      assetKey: 'cdm:3',
      name: 'Skid',
      nodeId: 3,
      metadata: [{ key: 'Tags', value: 'K-300' }],
    });

    const pins = toCriticalityPins(
      [byName, byExternalId, byTag],
      [
        buildRegisterAsset({ externalId: 'X-1', name: 'P101 Feed' }),
        buildRegisterAsset({ externalId: 'V-200', name: null }),
        buildRegisterAsset({ externalId: 'k300', name: 'Compressor' }),
      ],
    );

    expect(pins.map((pin) => pin.nodeId)).toEqual([1, 2, 3]);
  });

  it('prefers the same instance over a name match', () => {
    const named = makeTwinSceneAsset({ assetKey: 'cdm:1', name: 'Feed pump', nodeId: 1 });
    const same = makeTwinSceneAsset({ assetKey: 'reg:FLOC-1', name: 'Other', nodeId: 2 });

    const pins = toCriticalityPins(
      [named, same],
      [buildRegisterAsset({ externalId: 'FLOC-1', name: 'Feed pump' })],
    );

    expect(pins.map((pin) => pin.nodeId)).toEqual([2]);
  });

  it('pins the largest of the scene assets that match', () => {
    const part = makeTwinSceneAsset({
      assetKey: 'cdm:1',
      name: 'P-101',
      nodeId: 1,
      subtreeSize: 1,
    });
    const whole = makeTwinSceneAsset({
      assetKey: 'cdm:2',
      name: 'P-101',
      nodeId: 2,
      subtreeSize: 40,
    });

    const pins = toCriticalityPins([part, whole], [buildRegisterAsset({ name: 'P-101' })]);

    expect(pins.map((pin) => pin.nodeId)).toEqual([2]);
  });

  it('pins a scene asset once when several register assets match it', () => {
    const sceneAsset = makeTwinSceneAsset({ assetKey: 'cdm:1', name: 'P-101', nodeId: 1 });

    const pins = toCriticalityPins(
      [sceneAsset],
      [
        buildRegisterAsset({ externalId: 'FLOC-1', name: 'P-101' }),
        buildRegisterAsset({ externalId: 'FLOC-2', name: 'P-101' }),
      ],
    );

    expect(pins).toHaveLength(1);
  });

  it('names the pin after the scene asset when the register asset has no name', () => {
    const sceneAsset = makeTwinSceneAsset({ assetKey: 'reg:FLOC-1', name: 'Scene pump' });

    const [pin] = toCriticalityPins(
      [sceneAsset],
      [buildRegisterAsset({ externalId: 'FLOC-1', name: null })],
    );

    expect(pin.name).toBe('Scene pump');
  });

  it('pins nothing for a register asset that is not in the scene', () => {
    const sceneAsset = makeTwinSceneAsset({ assetKey: 'cdm:1', name: 'Other' });

    expect(toCriticalityPins([sceneAsset], [buildRegisterAsset({ name: 'P-101' })])).toEqual([]);
  });
});

function buildRegisterAsset(overrides: Partial<AssetListItem>): AssetListItem {
  return {
    space: 'reg',
    externalId: 'FLOC-9',
    name: 'Asset',
    description: null,
    plantName: null,
    flocStatus: null,
    abcIndicatorName: HIGH,
    ...overrides,
  };
}
