import { createContext, useContext, useMemo } from 'react';

import { TimeseriesPreviewKind } from '../../../../enums/timeseriesPreviewKind';
import {
  getNumericTimeseriesIdentifiers,
  getTimeseriesKey,
  getTimeseriesUnit,
  isNonNumericTimeseries,
} from '../../../../lib/timeseriesProperties';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { TimeseriesPreview } from '../../../../types/timeseries';
import { useSelectedAsset } from '../../useSelectedAsset';
import { useAssetTimeseries } from '../useAssetTimeseries';
import { useTimeseriesTrends } from '../useTimeseriesTrends';

import { useTimeseriesChartViewModel } from './useTimeseriesChartViewModel';

const defaultDeps = { useAssetTimeseries, useTimeseriesTrends };

type UseAssetTimeseriesViewModelContextType = typeof defaultDeps;
const UseAssetTimeseriesViewModelContext =
  createContext<UseAssetTimeseriesViewModelContextType>(defaultDeps);

const NO_TIMESERIES: AssetInstanceDetails[] = [];

export type AssetTimeseriesItem = {
  timeseries: AssetInstanceDetails;
  unit: string | null;
  preview: TimeseriesPreview;
};

export function useAssetTimeseriesViewModel(limit?: number) {
  const assetIdentifier = useSelectedAsset();
  const { useAssetTimeseries: useSeries, useTimeseriesTrends: useTrends } = useContext(
    UseAssetTimeseriesViewModelContext,
  );
  const series = useSeries(assetIdentifier, limit);
  const trends = useTrends(getNumericTimeseriesIdentifiers(series.data?.items ?? NO_TIMESERIES));
  const chart = useTimeseriesChartViewModel(series.data?.items ?? NO_TIMESERIES, assetIdentifier);

  const allTimeseries = series.data?.items ?? NO_TIMESERIES;
  const { data: trendData, isError: isTrendError, isPending: isTrendPending } = trends;
  const items = useMemo(
    () =>
      allTimeseries.map((timeseries): AssetTimeseriesItem => ({
        timeseries,
        unit: getTimeseriesUnit(timeseries),
        preview: getPreview(timeseries, {
          data: trendData,
          isError: isTrendError,
          isPending: isTrendPending,
        }),
      })),
    [allTimeseries, trendData, isTrendError, isTrendPending],
  );

  return {
    items,
    chart,
    hasMore: series.data?.hasMore ?? false,
    isLoadingMore: series.isLoadingMore,
    isPending: series.isPending,
    isError: series.isError,
    error: series.error,
    isFetching: series.isFetching,
    retry: series.retry,
  };
}

function getPreview(
  timeseries: AssetInstanceDetails,
  trends: Pick<ReturnType<typeof useTimeseriesTrends>, 'data' | 'isError' | 'isPending'>,
): TimeseriesPreview {
  if (isNonNumericTimeseries(timeseries)) return { kind: TimeseriesPreviewKind.NON_NUMERIC };

  if (trends.isError) return { kind: TimeseriesPreviewKind.UNAVAILABLE };

  if (trends.isPending) return { kind: TimeseriesPreviewKind.LOADING };

  const trend = trends.data?.trends.get(getTimeseriesKey(timeseries));

  if (trend?.hasFailed) return { kind: TimeseriesPreviewKind.UNAVAILABLE };

  const points = trend?.points ?? [];

  return points.length > 0
    ? { kind: TimeseriesPreviewKind.READY, points }
    : { kind: TimeseriesPreviewKind.EMPTY };
}
