import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeAssetCase } from '../../../../../__mocks__/cases';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { CASE_QUERY_LIMIT } from '../../../../../constants/cases';
import { CaseStatus } from '../../../../../enums/caseStatus';
import type { AssetCaseService } from '../../../../../services/assets/cases/assetCase';
import type { AssetTimeseriesService } from '../../../../../services/assets/timeseries/assetTimeseries';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { UseAssetTimeseriesContext } from '../../../timeseries/useAssetTimeseries';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetCasesContext } from '../../useAssetCases';
import { useAssetCaseListViewModel } from '../useAssetCaseListViewModel';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const series = makeInstanceDetails({
  space: 'ts-space',
  externalId: 'PI.1',
  properties: [{ identifier: 'name', label: 'Name', value: 'Discharge pressure' }],
});

describe(useAssetCaseListViewModel.name, () => {
  const client = makeMockClient();
  let caseService: Pick<AssetCaseService, 'listAssetCases'>;
  let timeseriesService: Pick<AssetTimeseriesService, 'listAssetTimeseries'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = {
      listAssetCases: vi.fn(() =>
        Promise.resolve(
          makeLimitedList([
            makeAssetCase({
              timeseries: [
                { space: 'ts-space', externalId: 'PI.1' },
                { space: 'ts-space', externalId: 'PI.GONE' },
              ],
            }),
          ]),
        ),
      ),
    };
    timeseriesService = {
      listAssetTimeseries: vi.fn(() => Promise.resolve(makeLimitedList([series]))),
    };
    const QueryWrapper = makeQueryClientWrapper();
    const store = makeNavigationStore({ selectedAsset: assetIdentifier });

    wrapper = ({ children }) => (
      <UseAssetCasesContext.Provider value={{ createAssetCaseService: () => caseService }}>
        <UseAssetTimeseriesContext.Provider
          value={{ createAssetTimeseriesService: () => timeseriesService }}
        >
          <QueryWrapper>
            <AssetClientContext.Provider value={client}>
              <NavigationStoreContext.Provider value={store}>
                {children}
              </NavigationStoreContext.Provider>
            </AssetClientContext.Provider>
          </QueryWrapper>
        </UseAssetTimeseriesContext.Provider>
      </UseAssetCasesContext.Provider>
    );
  });

  it('is pending with no cases until the list arrives', async () => {
    const { result } = renderHook(() => useAssetCaseListViewModel(), { wrapper });

    expect(result.current.isPending).toBe(true);
    expect(result.current.cases).toEqual([]);
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('reads the cases of the selected asset', async () => {
    const { result } = renderHook(() => useAssetCaseListViewModel(), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(caseService.listAssetCases).toHaveBeenCalledWith(assetIdentifier, CASE_QUERY_LIMIT);
  });

  it('describes each case with its status, assignee, range and series names', async () => {
    const { result } = renderHook(() => useAssetCaseListViewModel(), { wrapper });

    await waitFor(() =>
      expect(result.current.cases[0]?.series[0]?.name).toBe('Discharge pressure'),
    );
    expect(result.current.cases).toEqual([
      {
        key: 'sp-asset-passport-data:case-1',
        title: 'Discharge pressure spike',
        description: 'Pressure went over the OWE high limit twice.',
        statusLabel: 'Open',
        assignee: 'Kim Lee',
        createdLabel: 'Sam Operator · 13 Nov 2026',
        rangeLabel: '1 Nov 2026, 00:00 UTC – 2 Nov 2026, 00:00 UTC',
        series: [
          { key: 'ts-space:PI.1', name: 'Discharge pressure' },
          { key: 'ts-space:PI.GONE', name: 'PI.GONE' },
        ],
      },
    ]);
  });

  it('labels a case with no assignee, author or range', async () => {
    vi.mocked(caseService.listAssetCases).mockResolvedValue(
      makeLimitedList([
        makeAssetCase({
          status: CaseStatus.CLOSED,
          assignee: null,
          author: null,
          rangeStart: null,
          rangeEnd: null,
        }),
      ]),
    );
    const { result } = renderHook(() => useAssetCaseListViewModel(), { wrapper });

    await waitFor(() => expect(result.current.cases).toHaveLength(1));
    expect(result.current.cases[0]).toEqual(
      expect.objectContaining({
        statusLabel: 'Closed',
        assignee: 'Unassigned',
        createdLabel: 'Unknown author · 13 Nov 2026',
        rangeLabel: 'No time range',
      }),
    );
  });

  it('reports a failed load', async () => {
    vi.mocked(caseService.listAssetCases).mockRejectedValue(new Error('Forbidden'));
    const { result } = renderHook(() => useAssetCaseListViewModel(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Forbidden');
  });
});
