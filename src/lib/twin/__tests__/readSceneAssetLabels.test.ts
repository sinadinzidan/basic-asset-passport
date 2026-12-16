import { describe, expect, it } from 'vitest';

import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import { readSceneAssetLabels } from '../readSceneAssetLabels';

describe(readSceneAssetLabels.name, () => {
  it('reads the name, external ID and tags of every 3D asset once', () => {
    const labels = readSceneAssetLabels([
      makeTwinSceneAsset({
        assetKey: 'cdm:P-101',
        name: 'Feed pump',
        metadata: [{ key: 'Tags', value: 'P-101, P-101A' }],
      }),
      makeTwinSceneAsset({ assetKey: 'cdm:P-102', name: ' Feed pump ', metadata: [] }),
    ]);

    expect(labels).toEqual(['Feed pump', 'P-101', 'P-101A', 'P-102']);
  });

  it('leaves out blank names', () => {
    expect(
      readSceneAssetLabels([
        makeTwinSceneAsset({ assetKey: 'cdm:P-101', name: '  ', metadata: [] }),
      ]),
    ).toEqual(['P-101']);
  });
});
