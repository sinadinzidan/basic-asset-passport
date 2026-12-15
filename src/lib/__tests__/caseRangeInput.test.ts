import { describe, expect, it } from 'vitest';

import { parseUtcInputValue, toUtcInputValue } from '../caseRangeInput';

describe(toUtcInputValue.name, () => {
  it('writes a time as a UTC date-time input value to the minute', () => {
    expect(toUtcInputValue(Date.parse('2026-12-15T08:05:30.000Z'))).toBe('2026-12-15T08:05');
  });
});

describe(parseUtcInputValue.name, () => {
  it('reads a date-time input value as UTC', () => {
    expect(parseUtcInputValue('2026-12-15T08:05')).toBe(Date.parse('2026-12-15T08:05:00.000Z'));
  });

  it('reads an empty or broken value as no time', () => {
    expect(parseUtcInputValue('')).toBeNull();
    expect(parseUtcInputValue('2026-12-15')).toBeNull();
    expect(parseUtcInputValue('2026-13-45T99:99')).toBeNull();
  });
});
