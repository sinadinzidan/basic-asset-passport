import { CaseStatus } from '../enums/caseStatus';
import type { AssetCaseService } from '../services/assets/cases/assetCase';
import type { AssetCase } from '../types/case';

export function makeAssetCase(overrides: Partial<AssetCase> = {}): AssetCase {
  return {
    space: 'sp-asset-passport-data',
    externalId: 'case-1',
    title: 'Discharge pressure spike',
    description: 'Pressure went over the OWE high limit twice.',
    status: CaseStatus.OPEN,
    assignee: 'Kim Lee',
    author: 'Sam Operator',
    createdTime: Date.parse('2026-11-13T08:00:00.000Z'),
    rangeStart: Date.parse('2026-11-01T00:00:00.000Z'),
    rangeEnd: Date.parse('2026-11-02T00:00:00.000Z'),
    timeseries: [{ space: 'sp-asset-passport-data', externalId: 'PI.1' }],
    ...overrides,
  };
}

export function makeCaseCountService(count = 1): Pick<AssetCaseService, 'countAssetCases'> {
  return { countAssetCases: vi.fn(() => Promise.resolve(count)) };
}
