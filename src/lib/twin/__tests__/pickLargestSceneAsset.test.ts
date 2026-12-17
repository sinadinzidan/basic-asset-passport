import { describe, expect, it } from 'vitest';

import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import { pickLargestSceneAsset } from '../pickLargestSceneAsset';

describe(pickLargestSceneAsset.name, () => {
  it('picks the scene asset with the largest subtree', () => {
    const small = makeTwinSceneAsset({ nodeId: 1, subtreeSize: 2 });
    const large = makeTwinSceneAsset({ nodeId: 2, subtreeSize: 30 });

    expect(pickLargestSceneAsset([small, large])).toBe(large);
  });

  it('keeps the first of equally large scene assets', () => {
    const first = makeTwinSceneAsset({ nodeId: 1, subtreeSize: 5 });
    const second = makeTwinSceneAsset({ nodeId: 2, subtreeSize: 5 });

    expect(pickLargestSceneAsset([first, second])).toBe(first);
  });

  it('picks nothing from no scene assets', () => {
    expect(pickLargestSceneAsset([])).toBeUndefined();
  });
});
