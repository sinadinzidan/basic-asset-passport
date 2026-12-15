import { describe, expect, it } from 'vitest';

import { CASE_STATUS_LABELS, CaseStatus, isCaseStatus } from '../caseStatus';

describe(isCaseStatus.name, () => {
  it('accepts every case status', () => {
    expect(Object.values(CaseStatus).every(isCaseStatus)).toBe(true);
  });

  it('rejects other values', () => {
    expect(isCaseStatus('Open')).toBe(false);
    expect(isCaseStatus(undefined)).toBe(false);
  });
});

describe('CASE_STATUS_LABELS', () => {
  it('labels each status', () => {
    expect(CASE_STATUS_LABELS).toEqual({
      [CaseStatus.OPEN]: 'Open',
      [CaseStatus.IN_PROGRESS]: 'In progress',
      [CaseStatus.CLOSED]: 'Closed',
    });
  });
});
