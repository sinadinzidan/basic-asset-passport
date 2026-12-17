import { describe, expect, it } from 'vitest';

import { inBatches } from '../inBatches';

describe(inBatches.name, () => {
  it('splits the items into batches of the given size, keeping their order', () => {
    expect(inBatches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('keeps all items in one batch when they fit', () => {
    expect(inBatches(['first', 'second'], 5)).toEqual([['first', 'second']]);
  });

  it('has no batches when there are no items', () => {
    expect(inBatches([], 3)).toEqual([]);
  });
});
