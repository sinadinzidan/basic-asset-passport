import { useQuery } from '@tanstack/react-query';
import { useContext } from 'react';

import {
  CALLOUT_SERIES_REFRESH_MS,
  CALLOUT_TREND_GRANULARITY,
  CALLOUT_TREND_WINDOW_MS,
} from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { toQueryState } from '../../../lib/queryState';
import { getTimeseriesKey } from '../../../lib/timeseriesProperties';
import type { TimeseriesIdentifier, TimeseriesTrend } from '../../../types/timeseries';

import { useTimeseriesClient } from './useTimeseriesClient';
import { UseTimeseriesTrendsContext } from './useTimeseriesTrends';

export type RecentTimeseriesTrends = {
  trends: Map<string, TimeseriesTrend>;
  fetchedAt: number;
};

export function useRecentTimeseriesTrends(identifiers: TimeseriesIdentifier[]) {
  const { now } = useContext(UseTimeseriesTrendsContext);
  const client = useTimeseriesClient();

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_ASSET_TIMESERIES,
      client.project,
      CALLOUT_TREND_GRANULARITY,
      identifiers.map(getTimeseriesKey).sort(),
    ],
    queryFn: async (): Promise<RecentTimeseriesTrends> => {
      const to = now();
      const trends = await client.getTrends(identifiers, {
        from: to - CALLOUT_TREND_WINDOW_MS,
        to,
        granularity: CALLOUT_TREND_GRANULARITY,
      });

      return {
        trends: new Map(trends.map((trend) => [getTimeseriesKey(trend), trend])),
        fetchedAt: to,
      };
    },
    enabled: identifiers.length > 0,
    refetchInterval: CALLOUT_SERIES_REFRESH_MS,
  });

  return toQueryState(query);
}
