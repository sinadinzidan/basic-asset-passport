import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeLimitedList } from '../../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeTwinSceneAsset } from '../../../../../__mocks__/threeD';
import {
  makeThreeDWrapper,
  THREE_D_TEST_NOW,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import { CALLOUT_SERIES_LIMIT } from '../../../../../constants/threeD';
import { TimeseriesPreviewKind } from '../../../../../enums/timeseriesPreviewKind';
import type { TimeseriesTrend } from '../../../../../types/timeseries';
import { useThreeDCalloutViewModel } from '../useThreeDCalloutViewModel';

const PASSPORT_ASSET = { space: 'reg', externalId: 'A-1' };
const NUMERIC = makeSeries('PI.1', 'Discharge pressure', 'numeric', 'bar');
const TEXT = makeSeries('PI.2', 'Mode', 'string');
const MODEL_DETAILS = makeInstanceDetails({
  ...PASSPORT_ASSET,
  properties: [
    { identifier: 'name', label: 'Name', value: 'Cooling Water Pump 21' },
    {
      identifier: 'description',
      label: 'Description',
      value: 'Pumps cooling water to the gas train',
    },
    { identifier: 'plantName', label: 'Plant', value: 'North Plant' },
    { identifier: 'flocStatus', label: 'Status', value: 'Running' },
    { identifier: 'abcIndicatorName', label: 'Criticality', value: 'High' },
  ],
});

describe(useThreeDCalloutViewModel.name, () => {
  it('is looking the asset up first, with nothing to open yet', () => {
    const { result } = renderViewModel({
      passportAssetLookup: { findPassportAsset: () => new Promise(() => undefined) },
    });

    expect(result.current.isLookingUp).toBe(true);
    expect(result.current.canOpenDetails).toBe(false);
    expect(result.current.canShowSeries).toBe(true);
    expect(result.current.isLoadingSeries).toBe(true);
    expect(result.current.isNotInRegister).toBe(false);
    expect(result.current.isFactListShown).toBe(false);
    expect(result.current.isSeriesListEmpty).toBe(false);
  });

  it('looks the asset up in P&IDs by its scene identity and its register identity', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.caseAsset).toEqual(PASSPORT_ASSET));

    expect(result.current.diagramLookupAssets).toEqual([
      { space: 'asset-instance-space', externalId: 'FLOC-100' },
      PASSPORT_ASSET,
    ]);
  });

  it('says when the asset has no time series', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isSeriesListEmpty).toBe(true));
  });

  it('opens the asset page of the asset found in the register', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({ store });

    await waitFor(() => expect(result.current.canOpenDetails).toBe(true));
    act(() => result.current.openDetails());

    expect(store.getState().navigationState.selectedAsset).toEqual(PASSPORT_ASSET);
  });

  it('does nothing on open when the asset is not in the register', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({
      store,
      passportAssetLookup: { findPassportAsset: () => Promise.resolve(null) },
    });

    await waitFor(() => expect(result.current.isLookingUp).toBe(false));
    act(() => result.current.openDetails());

    expect(result.current.canOpenDetails).toBe(false);
    expect(result.current.canShowSeries).toBe(false);
    expect(result.current.isNotInRegister).toBe(true);
    expect(store.getState().navigationState.selectedAsset).toBeNull();
  });

  it('reports a failed lookup and retries it', async () => {
    const findPassportAsset = vi
      .fn()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(PASSPORT_ASSET);
    const { result } = renderViewModel({ passportAssetLookup: { findPassportAsset } });

    await waitFor(() => expect(result.current.hasLookupFailed).toBe(true));
    expect(result.current.lookupReason).toBe('403 Forbidden');
    expect(result.current.isNotInRegister).toBe(false);
    act(() => result.current.retryLookup());

    await waitFor(() => expect(result.current.canOpenDetails).toBe(true));
  });

  describe('asset details', () => {
    it('reads name, description, status, criticality and plant from the data model', async () => {
      const getAssetDetails = vi.fn(() => Promise.resolve(MODEL_DETAILS));
      const { result } = renderViewModel({ assetDetailsService: { getAssetDetails } });

      await waitFor(() => expect(result.current.isLoadingDetails).toBe(false));

      expect(getAssetDetails).toHaveBeenCalledWith(PASSPORT_ASSET);
      expect(result.current.title).toBe('Cooling Water Pump 21');
      expect(result.current.subtitle).toBe('Pumps cooling water to the gas train');
      expect(result.current.status).toBe('Running');
      expect(result.current.criticality).toBe('High');
      expect(result.current.facts).toEqual([
        { identifier: 'externalId', label: 'Functional location', value: 'A-1' },
        { identifier: 'plantName', label: 'Plant', value: 'North Plant' },
      ]);
      expect(result.current.isFactListShown).toBe(true);
    });

    it('shows the scene name and no facts while the asset is looked up', () => {
      const { result } = renderViewModel({
        passportAssetLookup: { findPassportAsset: () => new Promise(() => undefined) },
      });

      expect(result.current.isLoadingDetails).toBe(true);
      expect(result.current.title).toBe(makeTwinSceneAsset().name);
      expect(result.current.facts).toEqual([]);
    });

    it('does not read details for an asset that is not in the register', async () => {
      const getAssetDetails = vi.fn(() => Promise.resolve(MODEL_DETAILS));
      const { result } = renderViewModel({
        passportAssetLookup: { findPassportAsset: () => Promise.resolve(null) },
        assetDetailsService: { getAssetDetails },
      });

      await waitFor(() => expect(result.current.isLookingUp).toBe(false));

      expect(result.current.isLoadingDetails).toBe(false);
      expect(result.current.subtitle).toBe('CDF asset');
      expect(getAssetDetails).not.toHaveBeenCalled();
    });

    it('reports failed details and retries them', async () => {
      const getAssetDetails = vi
        .fn()
        .mockRejectedValueOnce(new Error('403 Forbidden'))
        .mockResolvedValue(MODEL_DETAILS);
      const { result } = renderViewModel({ assetDetailsService: { getAssetDetails } });

      await waitFor(() => expect(result.current.hasDetailsFailed).toBe(true));
      expect(result.current.detailsReason).toBe('403 Forbidden');
      expect(result.current.isFactListShown).toBe(false);
      act(() => result.current.retryDetails());

      await waitFor(() => expect(result.current.title).toBe('Cooling Water Pump 21'));
    });
  });

  it('asks for the first four time series of the asset', async () => {
    const listAssetTimeseries = vi.fn(() => Promise.resolve(makeLimitedList([NUMERIC])));
    const { result } = renderViewModel({ timeseriesService: { listAssetTimeseries } });

    await waitFor(() => expect(result.current.items).toHaveLength(1));

    expect(listAssetTimeseries).toHaveBeenCalledWith(PASSPORT_ASSET, CALLOUT_SERIES_LIMIT);
    expect(CALLOUT_SERIES_LIMIT).toBe(4);
  });

  it('derives the latest value, unit, age and trend from the 30-minute averages', async () => {
    const points = [
      { timestamp: THREE_D_TEST_NOW - 7_200_000, value: 6 },
      { timestamp: THREE_D_TEST_NOW - 1_800_000, value: 7.5 },
    ];
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC])) },
      trends: [{ space: 'ts', externalId: 'PI.1', points }],
    });

    await waitFor(() => expect(result.current.items[0]?.latest).toBeDefined());

    expect(result.current.items[0]).toEqual({
      key: 'ts:PI.1',
      name: 'Discharge pressure',
      description: undefined,
      unit: 'bar',
      preview: { kind: TimeseriesPreviewKind.READY, points },
      sparkline: expect.objectContaining({ linePath: expect.stringMatching(/^M/) }),
      latest: { value: 7.5, age: '30 min ago' },
      canOpenChart: true,
    });
  });

  it('marks a series with no readings as empty', async () => {
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC])) },
      trends: [{ space: 'ts', externalId: 'PI.1', points: [] }],
    });

    await waitFor(() =>
      expect(result.current.items[0]?.preview.kind).toBe(TimeseriesPreviewKind.EMPTY),
    );
    expect(result.current.items[0]?.latest).toBeUndefined();
    expect(result.current.items[0]?.sparkline).toBeNull();
  });

  it('marks a text series as not numeric and never asks for its trend', async () => {
    const getTrends = vi.fn(() => Promise.resolve([]));
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([TEXT])) },
      timeseriesClient: { project: 'p', getTrends },
    });

    await waitFor(() => expect(result.current.items).toHaveLength(1));

    expect(result.current.items[0]?.preview.kind).toBe(TimeseriesPreviewKind.NON_NUMERIC);
    expect(getTrends).not.toHaveBeenCalled();
  });

  it('marks the trends as unavailable when they cannot be read', async () => {
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC])) },
      timeseriesClient: { project: 'p', getTrends: () => Promise.reject(new Error('boom')) },
    });

    await waitFor(() =>
      expect(result.current.items[0]?.preview.kind).toBe(TimeseriesPreviewKind.UNAVAILABLE),
    );
  });

  it('marks a series whose own read failed as unavailable', async () => {
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC])) },
      trends: [{ space: 'ts', externalId: 'PI.1', points: [], hasFailed: true }],
    });

    await waitFor(() =>
      expect(result.current.items[0]?.preview.kind).toBe(TimeseriesPreviewKind.UNAVAILABLE),
    );
  });

  it('opens a numeric series in the trend chart, scoped to the asset in the register', async () => {
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC])) },
    });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    act(() => result.current.openChart('ts:PI.1'));

    expect(result.current.chart.isOpen).toBe(true);
    expect(result.current.chart.configuration?.title).toBe('Discharge pressure');
    expect(result.current.chart.source.scopeKey).toBe('timeseries:p:reg:A-1');
  });

  it('does not open a text series in the trend chart', async () => {
    const { result } = renderViewModel({
      timeseriesService: { listAssetTimeseries: () => Promise.resolve(makeLimitedList([TEXT])) },
    });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    act(() => result.current.openChart('ts:PI.2'));

    expect(result.current.items[0]?.canOpenChart).toBe(false);
    expect(result.current.chart.isOpen).toBe(false);
  });

  it('says when the asset has more series than it lists', async () => {
    const { result } = renderViewModel({
      timeseriesService: {
        listAssetTimeseries: () => Promise.resolve(makeLimitedList([NUMERIC], true)),
      },
    });

    await waitFor(() => expect(result.current.hasMoreSeries).toBe(true));
  });

  it('reports a failed series list and retries it', async () => {
    const listAssetTimeseries = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(makeLimitedList([NUMERIC]));
    const { result } = renderViewModel({ timeseriesService: { listAssetTimeseries } });

    await waitFor(() => expect(result.current.hasSeriesFailed).toBe(true));
    expect(result.current.seriesReason).toBe('boom');
    expect(result.current.isSeriesListEmpty).toBe(false);
    act(() => result.current.retrySeries());

    await waitFor(() => expect(result.current.items).toHaveLength(1));
  });
});

type ViewModelOptions = Omit<ThreeDTestOptions, 'timeseriesClient'> & {
  trends?: TimeseriesTrend[];
  timeseriesClient?: ThreeDTestOptions['timeseriesClient'];
};

function renderViewModel({ trends = [], timeseriesClient, ...options }: ViewModelOptions = {}) {
  const wrapper = makeThreeDWrapper({
    passportAssetLookup: { findPassportAsset: () => Promise.resolve(PASSPORT_ASSET) },
    timeseriesClient: timeseriesClient ?? {
      project: 'p',
      getTrends: () => Promise.resolve(trends),
    },
    ...options,
  });

  return renderHook(() => useThreeDCalloutViewModel(makeTwinSceneAsset()), { wrapper });
}

function makeSeries(externalId: string, name: string, type: string, unit?: string) {
  return makeInstanceDetails({
    space: 'ts',
    externalId,
    properties: [
      { identifier: 'name', label: 'Name', value: name },
      { identifier: 'type', label: 'Type', value: type },
      ...(unit ? [{ identifier: 'engunits', label: 'Engineering units', value: unit }] : []),
    ],
  });
}
