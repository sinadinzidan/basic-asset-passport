import { describe, expect, it } from 'vitest';

import { getNextListIndex } from '../listNavigation';

describe(getNextListIndex.name, () => {
  it('moves down and stops at the last item', () => {
    expect(getNextListIndex({ key: 'ArrowDown', index: 0, count: 3 })).toBe(1);
    expect(getNextListIndex({ key: 'ArrowDown', index: 2, count: 3 })).toBe(2);
  });

  it('moves up and stops at the first item', () => {
    expect(getNextListIndex({ key: 'ArrowUp', index: 2, count: 3 })).toBe(1);
    expect(getNextListIndex({ key: 'ArrowUp', index: 0, count: 3 })).toBe(0);
  });

  it('jumps to the ends with Home and End', () => {
    expect(getNextListIndex({ key: 'Home', index: 2, count: 3 })).toBe(0);
    expect(getNextListIndex({ key: 'End', index: 0, count: 3 })).toBe(2);
  });

  it('ignores other keys and empty lists', () => {
    expect(getNextListIndex({ key: 'a', index: 0, count: 3 })).toBeUndefined();
    expect(getNextListIndex({ key: 'Home', index: 0, count: 0 })).toBeUndefined();
  });
});
