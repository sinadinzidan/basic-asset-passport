import { describe, expect, it } from 'vitest';

import { formatCaseRange, formatCaseTime } from '../caseRange';

describe(formatCaseTime.name, () => {
  it('formats a time in UTC to the minute', () => {
    expect(formatCaseTime(Date.parse('2026-06-18T08:05:30.000Z'))).toBe('18 Jun 2026, 08:05 UTC');
  });
});

describe(formatCaseRange.name, () => {
  it('joins the start and end times', () => {
    expect(
      formatCaseRange(
        Date.parse('2026-06-18T08:00:00.000Z'),
        Date.parse('2026-12-15T08:00:00.000Z'),
      ),
    ).toBe('18 Jun 2026, 08:00 UTC – 15 Dec 2026, 08:00 UTC');
  });
});
