import { ChartRange, createChartConfiguration } from '@flows/trend-chart';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import type { AssetCaseService } from '../../../../../services/assets/cases/assetCase';
import { SuccessToastContext } from '../../../../general/useSuccessToast';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAddAssetCaseContext } from '../../useAddAssetCase';
import { useCreateCaseViewModel } from '../useCreateCaseViewModel';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const pressure = makeSeries('PI.1', 'Discharge pressure');
const flow = makeSeries('PI.2', 'Flow');
const RANGE_START = Date.parse('2026-11-01T00:00:00.000Z');
const RANGE_END = Date.parse('2026-11-02T00:00:00.000Z');
const draft = { title: 'Pressure spike', description: '', assignee: 'Kim Lee' };

describe(useCreateCaseViewModel.name, () => {
  const client = makeMockClient();
  let caseService: Pick<AssetCaseService, 'createAssetCase'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = { createAssetCase: vi.fn(() => Promise.resolve()) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAddAssetCaseContext.Provider value={{ createAssetCaseService: () => caseService }}>
        <QueryWrapper>
          <SuccessToastContext.Provider value={vi.fn()}>
            <AssetClientContext.Provider value={client}>{children}</AssetClientContext.Provider>
          </SuccessToastContext.Provider>
        </QueryWrapper>
      </UseAddAssetCaseContext.Provider>
    );
  });

  it('names the shown series of the chart and its visible range', () => {
    const { result } = renderViewModel(['ts-space:PI.1', 'ts-space:PI.2']);

    expect(result.current.series).toEqual([
      { key: 'ts-space:PI.1', name: 'Discharge pressure' },
      { key: 'ts-space:PI.2', name: 'Flow' },
    ]);
    expect(result.current.hasSeries).toBe(true);
    expect(result.current.rangeLabel).toBe('1 Nov 2026, 00:00 UTC – 2 Nov 2026, 00:00 UTC');
  });

  it('leaves out hidden series and series it does not know', () => {
    const { result } = renderViewModel(['ts-space:PI.1', 'ts-space:PI.2', 'ts-space:PI.X'], {
      hidden: 'ts-space:PI.2',
    });

    expect(result.current.series).toEqual([{ key: 'ts-space:PI.1', name: 'Discharge pressure' }]);
  });

  it('resolves a relative range against the chart time', () => {
    const nowMs = Date.parse('2026-12-15T08:00:00.000Z');
    const { result } = renderHook(
      () =>
        useCreateCaseViewModel(
          assetIdentifier,
          [pressure],
          createChartConfiguration(['ts-space:PI.1'], { range: ChartRange.ONE_DAY }),
          nowMs,
        ),
      { wrapper },
    );

    expect(result.current.rangeLabel).toBe('14 Dec 2026, 08:00 UTC – 15 Dec 2026, 08:00 UTC');
  });

  it('cannot save without a shown series', () => {
    const { result } = renderViewModel(['ts-space:PI.1'], { hidden: 'ts-space:PI.1' });

    expect(result.current.hasSeries).toBe(false);
    expect(result.current.canSave(draft)).toBe(false);
  });

  it('cannot save without a title or an assignee', () => {
    const { result } = renderViewModel(['ts-space:PI.1']);

    expect(result.current.canSave({ ...draft, title: ' ' })).toBe(false);
    expect(result.current.canSave({ ...draft, assignee: '' })).toBe(false);
    expect(result.current.canSave(draft)).toBe(true);
  });

  it('creates the case with the shown series and the visible range', async () => {
    // Arrange
    const onSaved = vi.fn();
    const { result } = renderViewModel(['ts-space:PI.1', 'ts-space:PI.2']);

    // Act
    act(() => result.current.save(draft, onSaved));

    // Assert
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(caseService.createAssetCase).toHaveBeenCalledWith(assetIdentifier, {
      ...draft,
      timeseries: [
        { space: 'ts-space', externalId: 'PI.1' },
        { space: 'ts-space', externalId: 'PI.2' },
      ],
      rangeStart: RANGE_START,
      rangeEnd: RANGE_END,
    });
  });

  it('reports a failed save and keeps the form open', async () => {
    // Arrange
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const onSaved = vi.fn();
    const { result } = renderViewModel(['ts-space:PI.1']);

    // Act
    act(() => result.current.save(draft, onSaved));

    // Assert
    await waitFor(() => expect(result.current.saveErrorReason).toBe('Forbidden'));
    expect(onSaved).not.toHaveBeenCalled();
  });

  function renderViewModel(seriesIds: string[], options: { hidden?: string } = {}) {
    const base = createChartConfiguration(seriesIds, {
      range: ChartRange.CUSTOM,
      window: { start: RANGE_START, end: RANGE_END },
    });
    const configuration = {
      ...base,
      series: base.series.map((entry) => ({
        ...entry,
        isVisible: entry.seriesId !== options.hidden,
      })),
    };

    return renderHook(
      () => useCreateCaseViewModel(assetIdentifier, [pressure, flow], configuration, RANGE_END),
      { wrapper },
    );
  }
});

function makeSeries(externalId: string, name: string) {
  return makeInstanceDetails({
    space: 'ts-space',
    externalId,
    properties: [{ identifier: 'name', label: 'Name', value: name }],
  });
}
