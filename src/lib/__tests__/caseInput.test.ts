import { describe, expect, it } from 'vitest';

import {
  CASE_ASSIGNEE_MAX_LENGTH,
  CASE_INVALID_MESSAGE,
  CASE_TITLE_MAX_LENGTH,
} from '../../constants/cases';
import type { NewAssetCase } from '../../types/case';
import { isNewAssetCaseValid, normalizeNewAssetCase } from '../caseInput';

describe(isNewAssetCaseValid.name, () => {
  it('accepts a case with a title, an assignee, a series and a range', () => {
    expect(isNewAssetCaseValid(makeCase())).toBe(true);
  });

  it('accepts a case without a description', () => {
    expect(isNewAssetCaseValid(makeCase({ description: '' }))).toBe(true);
  });

  it('rejects a blank title or a title over the limit', () => {
    expect(isNewAssetCaseValid(makeCase({ title: '  ' }))).toBe(false);
    expect(isNewAssetCaseValid(makeCase({ title: 'a'.repeat(CASE_TITLE_MAX_LENGTH + 1) }))).toBe(
      false,
    );
  });

  it('rejects a blank assignee or an assignee over the limit', () => {
    expect(isNewAssetCaseValid(makeCase({ assignee: ' ' }))).toBe(false);
    expect(
      isNewAssetCaseValid(makeCase({ assignee: 'a'.repeat(CASE_ASSIGNEE_MAX_LENGTH + 1) })),
    ).toBe(false);
  });

  it('rejects a case without a time series', () => {
    expect(isNewAssetCaseValid(makeCase({ timeseries: [] }))).toBe(false);
  });

  it('rejects a range that does not end after it starts', () => {
    expect(isNewAssetCaseValid(makeCase({ rangeStart: 2_000, rangeEnd: 2_000 }))).toBe(false);
    expect(isNewAssetCaseValid(makeCase({ rangeStart: 3_000, rangeEnd: 2_000 }))).toBe(false);
  });
});

describe(normalizeNewAssetCase.name, () => {
  it('trims the text fields', () => {
    expect(
      normalizeNewAssetCase(
        makeCase({ title: ' Spike ', description: ' Check it ', assignee: ' Kim ' }),
      ),
    ).toEqual(makeCase({ title: 'Spike', description: 'Check it', assignee: 'Kim' }));
  });

  it('throws the invalid-case message for an invalid case', () => {
    expect(() => normalizeNewAssetCase(makeCase({ title: '' }))).toThrow(CASE_INVALID_MESSAGE);
  });
});

function makeCase(overrides: Partial<NewAssetCase> = {}): NewAssetCase {
  return {
    title: 'Pressure spike',
    description: 'Look into it',
    assignee: 'Kim Lee',
    timeseries: [{ space: 'ts-space', externalId: 'PI.1' }],
    rangeStart: 1_000,
    rangeEnd: 2_000,
    ...overrides,
  };
}
