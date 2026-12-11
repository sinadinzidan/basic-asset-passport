import { describe, expect, it } from 'vitest';

import { formatCount } from '../formatCount';

describe(formatCount.name, () => {
  it('groups thousands', () => {
    expect(formatCount(1234567)).toBe('1,234,567');
  });

  it('keeps a small number as it is', () => {
    expect(formatCount(42)).toBe('42');
  });
});
