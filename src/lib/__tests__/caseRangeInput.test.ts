import { describe, expect, it } from 'vitest';

import { CaseRangePreset } from '../../enums/caseRangePreset';
import {
  fromPickerDate,
  parseUtcInputValue,
  toPickerDate,
  toPickerShortcuts,
  toUtcInputValue,
} from '../caseRangeInput';

const MORNING = Date.parse('2026-12-15T08:05:00.000Z');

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

describe(toPickerDate.name, () => {
  it('shows the UTC wall time in the picker', () => {
    expect(toPickerDate(MORNING).format('YYYY-MM-DD HH:mm')).toBe('2026-12-15 08:05');
  });
});

describe(fromPickerDate.name, () => {
  it('reads the wall time of the picker back as UTC', () => {
    expect(fromPickerDate(toPickerDate(MORNING))).toBe(MORNING);
  });

  it('reads no date as no time', () => {
    expect(fromPickerDate(null)).toBeNull();
  });
});

describe(toPickerShortcuts.name, () => {
  it('gives each shortcut its range as picker dates', () => {
    const [shortcut] = toPickerShortcuts([
      {
        id: CaseRangePreset.LAST_DAY,
        label: 'Last 24 hours',
        rangeStart: MORNING - 86_400_000,
        rangeEnd: MORNING,
      },
    ]);

    expect(shortcut?.label).toBe('Last 24 hours');
    expect(shortcut?.getValue()).toEqual([
      toPickerDate(MORNING - 86_400_000),
      toPickerDate(MORNING),
    ]);
  });
});
