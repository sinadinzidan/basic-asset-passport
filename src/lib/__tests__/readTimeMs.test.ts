import { describe, expect, it } from 'vitest';

import { readTimeMs } from '../readTimeMs';

describe(readTimeMs.name, () => {
  it('reads an ISO timestamp as milliseconds', () => {
    expect(readTimeMs('2026-11-01T00:00:00.000Z')).toBe(Date.UTC(2026, 10, 1));
  });

  it('is empty when there is no timestamp', () => {
    expect(readTimeMs(null)).toBeNull();
  });

  it('is empty when the timestamp cannot be read', () => {
    expect(readTimeMs('not a time')).toBeNull();
  });
});
