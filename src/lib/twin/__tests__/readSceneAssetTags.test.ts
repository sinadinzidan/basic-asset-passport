import { describe, expect, it } from 'vitest';

import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import { readSceneAssetTags } from '../readSceneAssetTags';

describe(readSceneAssetTags.name, () => {
  it('reads every tag of the asset', () => {
    const asset = makeTwinSceneAsset({
      metadata: [
        { key: 'Tags', value: 'P-101, P-101A' },
        { key: 'Aliases', value: 'Feed pump' },
      ],
    });

    expect(readSceneAssetTags(asset)).toEqual(['P-101', 'P-101A']);
  });

  it('has no tags when the asset has none', () => {
    expect(readSceneAssetTags(makeTwinSceneAsset())).toEqual([]);
  });
});
