import { MODEL } from '../../../config/model';
import { CASE_EXTERNAL_ID_PREFIX, CASE_QUERY_LIMIT } from '../../../constants/cases';
import { CaseStatus } from '../../../enums/caseStatus';
import { normalizeNewAssetCase } from '../../../lib/caseInput';
import { getInstanceKey } from '../../../lib/instanceKey';
import { toLimitedList } from '../../../lib/limitedList';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetCase, NewAssetCase } from '../../../types/case';
import type { LimitedList } from '../../../types/list';

import type { AssetCaseService } from './assetCase';

export type MockCaseStore = Map<string, AssetCase[]>;

type MockAssetCaseDeps = {
  generateId: () => string;
  now: () => number;
  readAuthor: () => Promise<string | null>;
};

const defaultDeps: MockAssetCaseDeps = {
  generateId: () => crypto.randomUUID(),
  now: () => Date.now(),
  readAuthor: () => Promise.resolve(null),
};

class MockAssetCaseService implements AssetCaseService {
  constructor(
    private readonly store: MockCaseStore,
    private readonly deps: MockAssetCaseDeps,
  ) {}

  listAssetCases = (
    assetIdentifier: AssetIdentifier,
    limit: number = CASE_QUERY_LIMIT,
  ): Promise<LimitedList<AssetCase>> => {
    const newestFirst = [...this.readCases(assetIdentifier)].sort(
      (left, right) => right.createdTime - left.createdTime,
    );

    return Promise.resolve(toLimitedList(newestFirst, limit));
  };

  countAssetCases = (assetIdentifier: AssetIdentifier): Promise<number> => {
    return Promise.resolve(this.readCases(assetIdentifier).length);
  };

  createAssetCase = async (
    assetIdentifier: AssetIdentifier,
    input: NewAssetCase,
  ): Promise<void> => {
    const newCase = normalizeNewAssetCase(input);
    const author = await this.deps.readAuthor();

    this.store.set(getInstanceKey(assetIdentifier), [
      ...this.readCases(assetIdentifier),
      {
        space: MODEL.instanceSpace,
        externalId: `${CASE_EXTERNAL_ID_PREFIX}${this.deps.generateId()}`,
        title: newCase.title,
        description: newCase.description || null,
        status: CaseStatus.OPEN,
        assignee: newCase.assignee,
        author,
        createdTime: this.deps.now(),
        rangeStart: newCase.rangeStart,
        rangeEnd: newCase.rangeEnd,
        timeseries: newCase.timeseries.map(({ space, externalId }) => ({ space, externalId })),
      },
    ]);
  };

  private readCases(assetIdentifier: AssetIdentifier): AssetCase[] {
    return this.store.get(getInstanceKey(assetIdentifier)) ?? [];
  }
}

export function createMockCaseStore(): MockCaseStore {
  return new Map();
}

export function createMockAssetCaseService(
  store: MockCaseStore,
  overrides?: Partial<MockAssetCaseDeps>,
): AssetCaseService {
  return new MockAssetCaseService(store, { ...defaultDeps, ...overrides });
}
