import { describe, expect, it } from 'vitest';

import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import { toDiagramLookupAssets } from '../toDiagramLookupAssets';

const SCENE_ASSET = makeTwinSceneAsset();
const SCENE_IDENTIFIER = { space: 'asset-instance-space', externalId: 'FLOC-100' };

describe(toDiagramLookupAssets.name, () => {
  it('looks up the scene asset and the register asset when they differ', () => {
    const passportAsset = { space: 'reg', externalId: 'A-1' };

    expect(toDiagramLookupAssets(SCENE_ASSET, passportAsset)).toEqual([
      SCENE_IDENTIFIER,
      passportAsset,
    ]);
  });

  it('looks up the scene asset once when it is the register asset', () => {
    expect(toDiagramLookupAssets(SCENE_ASSET, SCENE_IDENTIFIER)).toEqual([SCENE_IDENTIFIER]);
  });

  it('looks up the scene asset alone before the register asset is known', () => {
    expect(toDiagramLookupAssets(SCENE_ASSET, undefined)).toEqual([SCENE_IDENTIFIER]);
  });
});
