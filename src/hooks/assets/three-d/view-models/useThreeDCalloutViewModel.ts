import { MODEL } from '../../../../config/model';
import { CALLOUT_FALLBACK_DESCRIPTION, CALLOUT_SERIES_LIMIT } from '../../../../constants/threeD';
import { TimeseriesPreviewKind } from '../../../../enums/timeseriesPreviewKind';
import { getAssetFacts, getPropertyValue } from '../../../../lib/assetProperties';
import { getErrorReason } from '../../../../lib/errorReason';
import {
  getTimeseriesKey,
  getTimeseriesName,
  getTimeseriesUnit,
  isNonNumericTimeseries,
} from '../../../../lib/timeseriesProperties';
import { formatReadingAgeMessage } from '../../../../lib/twin/twinMessage';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { TwinSceneAsset } from '../../../../types/scene';
import type { CalloutSeriesItem } from '../../../../types/threeDCallout';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetTimeseries } from '../../timeseries/useAssetTimeseries';
import {
  useRecentTimeseriesTrends,
  type RecentTimeseriesTrends,
} from '../../timeseries/useRecentTimeseriesTrends';
import { useTimeseriesChartViewModel } from '../../timeseries/view-models/useTimeseriesChartViewModel';
import { useAssetDetails } from '../../useAssetDetails';
import { usePassportAsset } from '../usePassportAsset';

const NO_TIMESERIES: AssetInstanceDetails[] = [];
const DESCRIPTION_PROPERTY = 'description';
const SCENE_ASSET_SPACE = 'scene-asset';
const FACT_PROPERTY_IDENTIFIERS = [MODEL.properties.asset.plantName];

type TrendsState = Pick<
  ReturnType<typeof useRecentTimeseriesTrends>,
  'data' | 'isError' | 'isPending'
>;

export function useThreeDCalloutViewModel(asset: TwinSceneAsset) {
  const selectAsset = useNavigationState((store) => store.actions.selectAsset);
  const lookup = usePassportAsset(asset);
  const details = useAssetDetails(lookup.data);
  const series = useAssetTimeseries(lookup.data, CALLOUT_SERIES_LIMIT);

  const allSeries = series.data?.items ?? NO_TIMESERIES;
  const numericSeries = allSeries.filter((timeseries) => !isNonNumericTimeseries(timeseries));
  const trends = useRecentTimeseriesTrends(
    numericSeries.map(({ space, externalId }) => ({ space, externalId })),
  );

  const items = allSeries.map((timeseries) => toSeriesItem(timeseries, trends));
  const chart = useTimeseriesChartViewModel(
    allSeries,
    lookup.data ?? { space: SCENE_ASSET_SPACE, externalId: asset.assetKey },
  );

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
    facts: lookup.data ? getAssetFacts(lookup.data, details.data, FACT_PROPERTY_IDENTIFIERS) : [],
    isLoadingDetails: lookup.isPending || (lookup.data !== undefined && details.isPending),
    hasDetailsFailed: details.isError,
    detailsReason: getErrorReason(details.error),
    isRetryingDetails: details.isFetching,
    retryDetails: details.retry,
    isLookingUp: lookup.isPending,
    hasLookupFailed: lookup.isError,
    lookupReason: getErrorReason(lookup.error),
    retryLookup: lookup.retry,
    isInRegister: lookup.data !== undefined,
    canOpenDetails: lookup.data !== undefined,
    openDetails,
    items,
    hasMoreSeries: series.data?.hasMore ?? false,
    canShowSeries: lookup.isPending || lookup.data !== undefined,
    isLoadingSeries: lookup.isPending || (lookup.data !== undefined && series.isPending),
    hasSeriesFailed: series.isError,
    seriesError: series.error,
    retrySeries: series.retry,
    openChart,
    chart,
    chartSeries: allSeries,
    caseSeries: numericSeries,
    caseAsset: lookup.data,
  };
}

function toSeriesItem(timeseries: AssetInstanceDetails, trends: TrendsState): CalloutSeriesItem {
  const description = getPropertyValue(timeseries, DESCRIPTION_PROPERTY);
  const base = {
    key: getTimeseriesKey(timeseries),
    name: getTimeseriesName(timeseries),
    description,
    unit: getTimeseriesUnit(timeseries),
    canOpenChart: !isNonNumericTimeseries(timeseries),
  };

  if (isNonNumericTimeseries(timeseries)) {
    return { ...base, preview: { kind: TimeseriesPreviewKind.NON_NUMERIC }, latest: undefined };
  }

  if (trends.isError) {
    return { ...base, preview: { kind: TimeseriesPreviewKind.UNAVAILABLE }, latest: undefined };
  }

  if (trends.isPending || trends.data === undefined) {
    return { ...base, preview: { kind: TimeseriesPreviewKind.LOADING }, latest: undefined };
  }

  return { ...base, ...readRecentTrend(timeseries, trends.data) };
}

function readRecentTrend(
  timeseries: AssetInstanceDetails,
  { trends, fetchedAt }: RecentTimeseriesTrends,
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
