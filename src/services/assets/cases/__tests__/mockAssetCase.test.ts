import { describe, expect, it, vi } from 'vitest';

import { CASE_INVALID_MESSAGE } from '../../../../constants/cases';
import { CaseStatus } from '../../../../enums/caseStatus';
import type { NewAssetCase } from '../../../../types/case';
import { createMockAssetCaseService, createMockCaseStore } from '../mockAssetCase';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const otherAsset = { space: 'asset-space', externalId: 'FLOC-2' };
const series = { space: 'ts-space', externalId: 'PI.1' };
const CREATED_AT = Date.parse('2026-11-13T08:00:00.000Z');
const RANGE_START = Date.parse('2026-11-01T00:00:00.000Z');
const RANGE_END = Date.parse('2026-11-02T00:00:00.000Z');

describe(createMockAssetCaseService.name, () => {
  it('lists no cases for an asset nothing was raised on', async () => {
    const service = makeService();

    const list = await service.listAssetCases(assetIdentifier);

    expect(list).toEqual({ items: [], hasMore: false });
  });

  it('keeps a created case in memory, open, with the author, time and range', async () => {
    // Arrange
    const service = makeService();

    // Act
    await service.createAssetCase(assetIdentifier, makeInput());
    const list = await service.listAssetCases(assetIdentifier);

    // Assert
    expect(list.items).toEqual([
      {
        space: 'sp-asset-passport-data',
        externalId: 'case-id-1',
        title: 'Pressure spike',
        description: 'Went over the limit.',
        status: CaseStatus.OPEN,
        assignee: 'Kim Lee',
        author: 'Sam Operator',
        createdTime: CREATED_AT,
        rangeStart: RANGE_START,
        rangeEnd: RANGE_END,
        timeseries: [series],
      },
    ]);
  });

  it('lists the cases newest first, up to the limit, and says when there are more', async () => {
    // Arrange
    const now = vi.fn().mockReturnValueOnce(1).mockReturnValueOnce(2).mockReturnValueOnce(3);
    const service = makeService({ now });

    await service.createAssetCase(assetIdentifier, makeInput({ title: 'First' }));
    await service.createAssetCase(assetIdentifier, makeInput({ title: 'Second' }));
    await service.createAssetCase(assetIdentifier, makeInput({ title: 'Third' }));

    // Act
    const list = await service.listAssetCases(assetIdentifier, 2);

    // Assert
    expect(list.items.map((item) => item.title)).toEqual(['Third', 'Second']);
    expect(list.hasMore).toBe(true);
  });

  it('keeps each asset to its own cases and counts them', async () => {
    const service = makeService();

    await service.createAssetCase(assetIdentifier, makeInput());
    await service.createAssetCase(assetIdentifier, makeInput());

    expect(await service.countAssetCases(assetIdentifier)).toBe(2);
    expect(await service.countAssetCases(otherAsset)).toBe(0);
    expect((await service.listAssetCases(otherAsset)).items).toEqual([]);
  });

  it('shares the cases between services on the same store', async () => {
    const store = createMockCaseStore();

    await makeService({}, store).createAssetCase(assetIdentifier, makeInput());

    expect(await makeService({}, store).countAssetCases(assetIdentifier)).toBe(1);
  });

  it('leaves the author out when it cannot be read', async () => {
    const service = makeService({ readAuthor: () => Promise.resolve(null) });

    await service.createAssetCase(assetIdentifier, makeInput());

    expect((await service.listAssetCases(assetIdentifier)).items[0]?.author).toBeNull();
  });

  it('stores an empty description as none', async () => {
    const service = makeService();

    await service.createAssetCase(assetIdentifier, makeInput({ description: ' ' }));

    expect((await service.listAssetCases(assetIdentifier)).items[0]?.description).toBeNull();
  });

  it('refuses a case that is not valid and stores nothing', async () => {
    const service = makeService();

    await expect(
      service.createAssetCase(assetIdentifier, makeInput({ rangeEnd: RANGE_START })),
    ).rejects.toThrow(CASE_INVALID_MESSAGE);
    expect(await service.countAssetCases(assetIdentifier)).toBe(0);
  });
});

function makeService(
  overrides: Partial<Parameters<typeof createMockAssetCaseService>[1]> = {},
  store = createMockCaseStore(),
) {
  let nextId = 0;

  return createMockAssetCaseService(store, {
    generateId: () => {
      nextId += 1;

      return `id-${nextId}`;
    },
    now: () => CREATED_AT,
    readAuthor: () => Promise.resolve('Sam Operator'),
    ...overrides,
  });
}

function makeInput(overrides: Partial<NewAssetCase> = {}): NewAssetCase {
  return {
    title: 'Pressure spike',
    description: 'Went over the limit.',
    assignee: 'Kim Lee',
    timeseries: [series],
    rangeStart: RANGE_START,
    rangeEnd: RANGE_END,
    ...overrides,
  };
}
