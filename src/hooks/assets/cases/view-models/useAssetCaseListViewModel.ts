import {
  CASE_QUERY_LIMIT,
  NO_CASE_RANGE_LABEL,
  UNASSIGNED_LABEL,
  UNKNOWN_CASE_AUTHOR_LABEL,
} from '../../../../constants/cases';
import { CASE_STATUS_LABELS } from '../../../../enums/caseStatus';
import { formatCaseRange } from '../../../../lib/caseRange';
import { formatNoteDate } from '../../../../lib/formatNoteDate';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { getTimeseriesKey, getTimeseriesName } from '../../../../lib/timeseriesProperties';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { AssetCase } from '../../../../types/case';
import type { CaseListItem } from '../../../../types/caseListItem';
import { useListLimit } from '../../../general/useListLimit';
import { useAssetTimeseries } from '../../timeseries/useAssetTimeseries';
import { useSelectedAsset } from '../../useSelectedAsset';
import { useAssetCases } from '../useAssetCases';

const NO_CASES: AssetCase[] = [];
const NO_TIMESERIES: AssetInstanceDetails[] = [];

export function useAssetCaseListViewModel() {
  const assetIdentifier = useSelectedAsset();
  const { limit, showMore } = useListLimit(CASE_QUERY_LIMIT);
  const { data, error, isError, isFetching, isPending, isLoadingMore, retry } = useAssetCases(
    assetIdentifier,
    limit,
  );
  const timeseries = useAssetTimeseries(assetIdentifier);

  const nameByKey = new Map(
    (timeseries.data?.items ?? NO_TIMESERIES).map((series) => [
      getTimeseriesKey(series),
      getTimeseriesName(series),
    ]),
  );

  return {
    cases: (data?.items ?? NO_CASES).map((item) => toCaseListItem(item, nameByKey)),
    hasMore: data?.hasMore ?? false,
    isLoadingMore,
    error,
    isError,
    isFetching,
    isPending,
    retry,
    showMore,
  };
}

function toCaseListItem(item: AssetCase, nameByKey: ReadonlyMap<string, string>): CaseListItem {
  return {
    key: getInstanceKey(item),
    title: item.title,
    description: item.description,
    statusLabel: CASE_STATUS_LABELS[item.status],
    assignee: item.assignee ?? UNASSIGNED_LABEL,
    createdLabel: `${item.author ?? UNKNOWN_CASE_AUTHOR_LABEL} · ${formatNoteDate(item.createdTime)}`,
    rangeLabel:
      item.rangeStart !== null && item.rangeEnd !== null
        ? formatCaseRange(item.rangeStart, item.rangeEnd)
        : NO_CASE_RANGE_LABEL,
    series: item.timeseries.map((series) => {
      const key = getTimeseriesKey(series);

      return { key, name: nameByKey.get(key) ?? series.externalId };
    }),
  };
}
