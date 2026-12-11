import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { topCenter } from '../topCenter';

const BOUNDS = new Box3(new Vector3(0, 0, 0), new Vector3(10, 4, 20));

describe(topCenter.name, () => {
  it('is the middle of the top face of the box', () => {
    expect(topCenter(BOUNDS).toArray()).toEqual([5, 4, 10]);
  });
});
