import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { ASSET_TREND_QUERY_OPTIONS } from '../../../constants/timeseries';
import { toQueryState } from '../../../lib/queryState';
import { getTimeseriesKey } from '../../../lib/timeseriesProperties';
import type {
  TimeseriesIdentifier,
  TimeseriesTrends,
  TimeseriesTrendsQueryOptions,
} from '../../../types/timeseries';

import { useTimeseriesClient } from './useTimeseriesClient';

const defaultDeps = { now: () => Date.now() };

type UseTimeseriesTrendsContextType = typeof defaultDeps;
export const UseTimeseriesTrendsContext =
  createContext<UseTimeseriesTrendsContextType>(defaultDeps);

export function useTimeseriesTrends(
  identifiers: TimeseriesIdentifier[],
  {
    windowMs,
    granularity,
    staleTimeMs,
    refetchIntervalMs,
  }: TimeseriesTrendsQueryOptions = ASSET_TREND_QUERY_OPTIONS,
) {
  const { now } = useContext(UseTimeseriesTrendsContext);
  const client = useTimeseriesClient();

  const query = useQuery({
    queryKey: [
      'timeseries-trends',
      client.project,
      granularity,
      windowMs,
      identifiers.map(getTimeseriesKey).sort(),
    ],
    queryFn: async (): Promise<TimeseriesTrends> => {
      const to = now();
      const trends = await client.getTrends(identifiers, { from: to - windowMs, to, granularity });

      return {
        trends: new Map(trends.map((trend) => [getTimeseriesKey(trend), trend])),
        fetchedAt: to,
      };
    },
    enabled: identifiers.length > 0,
    staleTime: staleTimeMs,
    refetchInterval: refetchIntervalMs,
  });

  return toQueryState(query);
}
