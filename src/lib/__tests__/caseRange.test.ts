import { describe, expect, it } from 'vitest';

import { formatCaseRange } from '../caseRange';

describe(formatCaseRange.name, () => {
  it('joins the start and end times', () => {
    expect(
      formatCaseRange(
        Date.parse('2026-06-18T08:00:00.000Z'),
        Date.parse('2026-12-15T08:00:00.000Z'),
      ),
    ).toBe('18 Jun 2026, 08:00 UTC – 15 Dec 2026, 08:00 UTC');
  });

  it('formats each time in UTC to the minute', () => {
    expect(
      formatCaseRange(
        Date.parse('2026-06-18T08:05:30.000Z'),
        Date.parse('2026-06-18T09:15:59.000Z'),
      ),
    ).toBe('18 Jun 2026, 08:05 UTC – 18 Jun 2026, 09:15 UTC');
  });
});
