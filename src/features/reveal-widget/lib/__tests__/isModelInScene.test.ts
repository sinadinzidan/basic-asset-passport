import { describe, expect, it } from 'vitest';

import { makeTwinScene, PLATFORM_MODEL, UTILITIES_MODEL } from '../../../../__mocks__/threeD';
import { isModelInScene } from '../isModelInScene';

describe(isModelInScene.name, () => {
  it('finds a revision that belongs to the scene', () => {
    expect(isModelInScene(makeTwinScene(), PLATFORM_MODEL.revisionId)).toBe(true);
  });

  it('rejects a revision the scene does not hold', () => {
    expect(isModelInScene(makeTwinScene(), UTILITIES_MODEL.revisionId)).toBe(false);
  });

  it('rejects any revision when there is no scene', () => {
    expect(isModelInScene(undefined, PLATFORM_MODEL.revisionId)).toBe(false);
  });
});
