import { describe, expect, it } from 'vitest';

import { CASE_RANGE_PRESET_LABELS, CaseRangePreset } from '../caseRangePreset';

describe('CASE_RANGE_PRESET_LABELS', () => {
  it('labels each preset', () => {
    expect(CASE_RANGE_PRESET_LABELS).toEqual({
      [CaseRangePreset.LAST_DAY]: 'Last 24 hours',
      [CaseRangePreset.LAST_WEEK]: 'Last 7 days',
      [CaseRangePreset.LAST_MONTH]: 'Last 30 days',
    });
  });
});
