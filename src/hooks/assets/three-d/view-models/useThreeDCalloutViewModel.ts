import { MODEL } from '../../../../config/model';
import {
  CALLOUT_FALLBACK_DESCRIPTION,
  CALLOUT_SERIES_LIMIT,
  CALLOUT_TREND_QUERY_OPTIONS,
} from '../../../../constants/threeD';
import { TimeseriesPreviewKind } from '../../../../enums/timeseriesPreviewKind';
import { getAssetFacts, getPropertyValue } from '../../../../lib/assetProperties';
import { getErrorReason } from '../../../../lib/errorReason';
import {
  getNumericTimeseriesIdentifiers,
  getTimeseriesKey,
  getTimeseriesName,
  getTimeseriesUnit,
  isNonNumericTimeseries,
} from '../../../../lib/timeseriesProperties';
import { toCalloutSparkline } from '../../../../lib/twin/calloutSparkline';
import { toDiagramLookupAssets } from '../../../../lib/twin/toDiagramLookupAssets';
import { formatReadingAgeMessage } from '../../../../lib/twin/twinMessage';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { TwinSceneAsset } from '../../../../types/scene';
import type { CalloutSeriesItem } from '../../../../types/threeDCallout';
import type { TimeseriesTrends } from '../../../../types/timeseries';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetTimeseries } from '../../timeseries/useAssetTimeseries';
import { useTimeseriesTrends } from '../../timeseries/useTimeseriesTrends';
import { useTimeseriesChartViewModel } from '../../timeseries/view-models/useTimeseriesChartViewModel';
import { useAssetDetails } from '../../useAssetDetails';
import { usePassportAsset } from '../usePassportAsset';

const NO_TIMESERIES: AssetInstanceDetails[] = [];
const FACT_PROPERTY_IDENTIFIERS = [MODEL.properties.asset.plantName];

type TrendsState = Pick<ReturnType<typeof useTimeseriesTrends>, 'data' | 'isError' | 'isPending'>;

export type ThreeDCalloutViewModel = ReturnType<typeof useThreeDCalloutViewModel>;

export function useThreeDCalloutViewModel(asset: TwinSceneAsset) {
  const selectAsset = useNavigationState((store) => store.actions.selectAsset);
  const lookup = usePassportAsset(asset);
  const details = useAssetDetails(lookup.data);
  const series = useAssetTimeseries(lookup.data, CALLOUT_SERIES_LIMIT);
  const trends = useTimeseriesTrends(
    getNumericTimeseriesIdentifiers(series.data?.items ?? NO_TIMESERIES),
    CALLOUT_TREND_QUERY_OPTIONS,
  );
  const chart = useTimeseriesChartViewModel(series.data?.items ?? NO_TIMESERIES, lookup.data);

  const allSeries = series.data?.items ?? NO_TIMESERIES;
  const numericSeries = allSeries.filter((timeseries) => !isNonNumericTimeseries(timeseries));
  const items = allSeries.map((timeseries) => toSeriesItem(timeseries, trends));
  const isLoadingDetails = lookup.isPending || (lookup.data !== undefined && details.isPending);
  const facts = lookup.data
    ? getAssetFacts(lookup.data, details.data, FACT_PROPERTY_IDENTIFIERS)
    : [];
  const isLoadingSeries = lookup.isPending || (lookup.data !== undefined && series.isPending);

  function openChart(seriesKey: string): void {
    const item = items.find((candidate) => candidate.key === seriesKey);

    if (item?.canOpenChart) chart.openSeries(item.key, item.name);
  }

  function openDetails(): void {
    if (lookup.data) selectAsset(lookup.data);
  }

  return {
    title: getPropertyValue(details.data, MODEL.properties.asset.name) ?? asset.name,
    subtitle:
      getPropertyValue(details.data, MODEL.properties.asset.description) ??
      CALLOUT_FALLBACK_DESCRIPTION,
    status: getPropertyValue(details.data, MODEL.properties.asset.status),
    criticality: getPropertyValue(details.data, MODEL.properties.asset.criticality),
    facts,
    isFactListShown: facts.length > 0 && !isLoadingDetails && !details.isError,
    isLoadingDetails,
    hasDetailsFailed: details.isError,
    detailsReason: getErrorReason(details.error),
    isRetryingDetails: details.isFetching,
    retryDetails: details.retry,
    isLookingUp: lookup.isPending,
    hasLookupFailed: lookup.isError,
    lookupReason: getErrorReason(lookup.error),
    isRetryingLookup: lookup.isFetching,
    retryLookup: lookup.retry,
    isNotInRegister: !lookup.isPending && !lookup.isError && lookup.data === undefined,
    canOpenDetails: lookup.data !== undefined,
    openDetails,
    items,
    hasMoreSeries: series.data?.hasMore ?? false,
    canShowSeries: lookup.isPending || lookup.data !== undefined,
    isLoadingSeries,
    hasSeriesFailed: series.isError,
    seriesReason: getErrorReason(series.error),
    isRetryingSeries: series.isFetching,
    retrySeries: series.retry,
    isSeriesListEmpty: !series.isError && !isLoadingSeries && items.length === 0,
    openChart,
    chart,
    chartSeries: allSeries,
    caseSeries: numericSeries,
    caseAsset: lookup.data,
    diagramLookupAssets: toDiagramLookupAssets(asset, lookup.data),
  };
}

function toSeriesItem(timeseries: AssetInstanceDetails, trends: TrendsState): CalloutSeriesItem {
  const description = getPropertyValue(timeseries, MODEL.properties.timeseries.description);
  const base = {
    key: getTimeseriesKey(timeseries),
    name: getTimeseriesName(timeseries),
    description,
    unit: getTimeseriesUnit(timeseries),
    canOpenChart: !isNonNumericTimeseries(timeseries),
  };

  const recentTrend = readSeriesTrend(timeseries, trends);

  return { ...base, ...recentTrend, sparkline: toCalloutSparkline(recentTrend.preview) };
}

function readSeriesTrend(
  timeseries: AssetInstanceDetails,
  trends: TrendsState,
): Pick<CalloutSeriesItem, 'preview' | 'latest'> {
  if (isNonNumericTimeseries(timeseries)) {
    return { preview: { kind: TimeseriesPreviewKind.NON_NUMERIC }, latest: undefined };
  }

  if (trends.isError) {
    return { preview: { kind: TimeseriesPreviewKind.UNAVAILABLE }, latest: undefined };
  }

  if (trends.isPending || trends.data === undefined) {
    return { preview: { kind: TimeseriesPreviewKind.LOADING }, latest: undefined };
  }

  return readRecentTrend(timeseries, trends.data);
}

function readRecentTrend(
  timeseries: AssetInstanceDetails,
  { trends, fetchedAt }: TimeseriesTrends,
): Pick<CalloutSeriesItem, 'preview' | 'latest'> {
  const trend = trends.get(getTimeseriesKey(timeseries));

  if (trend?.hasFailed) {
    return { preview: { kind: TimeseriesPreviewKind.UNAVAILABLE }, latest: undefined };
  }

  const points = trend?.points ?? [];
  const last = points[points.length - 1];

  if (last === undefined) {
    return { preview: { kind: TimeseriesPreviewKind.EMPTY }, latest: undefined };
  }

  return {
    preview: { kind: TimeseriesPreviewKind.READY, points },
    latest: { value: last.value, age: formatReadingAgeMessage(last.timestamp, fetchedAt) },
  };
}
