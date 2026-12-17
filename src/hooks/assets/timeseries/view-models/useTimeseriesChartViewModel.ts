import {
  ChartRange,
  createChartConfiguration,
  nowToMinuteMs,
  parseConfiguration,
  serialiseConfiguration,
  type ChartConfiguration,
  type ChartDataSource,
} from '@flows/trend-chart';
import { createContext, useContext, useMemo, useState } from 'react';

import {
  CHART_MOCK_SOURCE_NAME,
  CHART_OPEN_WINDOW_MS,
  CHART_SOURCE_NAME,
} from '../../../../constants/timeseries';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { createTimeseriesChartAdapter } from '../../../../services/assets/timeseries/timeseriesChartAdapter';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useTimeseriesClient } from '../useTimeseriesClient';

const defaultDeps = { now: () => Date.now() };

export type UseTimeseriesChartViewModelContextType = typeof defaultDeps;
export const UseTimeseriesChartViewModelContext =
  createContext<UseTimeseriesChartViewModelContextType>(defaultDeps);

export function useTimeseriesChartViewModel(
  series: readonly AssetInstanceDetails[],
  assetIdentifier: AssetIdentifier | undefined,
) {
  const { now } = useContext(UseTimeseriesChartViewModelContext);
  const options = useNavigationState((store) => store.navigationState.timeseriesChart ?? null);
  const changeTimeseriesChart = useNavigationState((store) => store.actions.changeTimeseriesChart);
  const client = useTimeseriesClient();

  const [nowMs, setNowMs] = useState(() => currentMinuteMs(now));

  const isOpen = options !== null && assetIdentifier !== undefined;
  const isSimulated = client.isSimulated === true;
  const assetKey = assetIdentifier ? getInstanceKey(assetIdentifier) : '';
  const source = useMemo<ChartDataSource>(
    () => ({
      adapter: createTimeseriesChartAdapter(client, series, {
        sourceName: isSimulated ? CHART_MOCK_SOURCE_NAME : CHART_SOURCE_NAME,
        isSimulated,
      }),
      scopeKey: `timeseries:${client.project}:${assetKey}`,
    }),
    [client, isSimulated, series, assetKey],
  );
  const configuration = useMemo<ChartConfiguration | null>(
    () => (options ? parseConfiguration(options, createChartConfiguration([])) : null),
    [options],
  );

  function openSeries(seriesId: string, title: string): void {
    const endMs = currentMinuteMs(now);

    setNowMs(endMs);
    changeTimeseriesChart(
      serialiseConfiguration(
        createChartConfiguration([seriesId], {
          title,
          range: ChartRange.CUSTOM,
          window: { start: endMs - CHART_OPEN_WINDOW_MS, end: endMs },
        }),
      ),
    );
  }

  function close(): void {
    changeTimeseriesChart(null);
  }

  function setConfiguration(next: ChartConfiguration): void {
    changeTimeseriesChart(serialiseConfiguration(next));
  }

  return {
    isOpen,
    source,
    configuration,
    nowMs,
    exportName: assetIdentifier?.externalId ?? '',
    openSeries,
    close,
    setConfiguration,
  };
}

function currentMinuteMs(now: () => number): number {
  return nowToMinuteMs(new Date(now()).toISOString());
}
