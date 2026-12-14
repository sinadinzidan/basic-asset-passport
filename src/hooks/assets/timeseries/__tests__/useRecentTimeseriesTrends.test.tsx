import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import {
  CALLOUT_SERIES_REFRESH_MS,
  CALLOUT_TREND_GRANULARITY,
  CALLOUT_TREND_WINDOW_MS,
} from '../../../../constants/threeD';
import { getTimeseriesKey } from '../../../../lib/timeseriesProperties';
import type { TimeseriesContextType } from '../../../../types/timeseries';
import { useRecentTimeseriesTrends } from '../useRecentTimeseriesTrends';
import { TimeseriesClientContext } from '../useTimeseriesClient';
import { UseTimeseriesTrendsContext } from '../useTimeseriesTrends';

const NOW = 1_800_000_000_000;
const first = { space: 'ts', externalId: 'PI.1' };
const second = { space: 'ts', externalId: 'PI.2' };

describe(useRecentTimeseriesTrends.name, () => {
  let client: TimeseriesContextType;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    client = {
      project: 'p',
      getTrends: vi.fn(() =>
        Promise.resolve([{ ...first, points: [{ timestamp: NOW - 1000, value: 4 }] }]),
      ),
    };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <TimeseriesClientContext.Provider value={client}>
        <UseTimeseriesTrendsContext.Provider value={{ now: () => NOW }}>
          <QueryWrapper>{children}</QueryWrapper>
        </UseTimeseriesTrendsContext.Provider>
      </TimeseriesClientContext.Provider>
    );
  });

  it('reads the last 24 hours of the series as 30-minute averages in one batch', async () => {
    const { result } = renderHook(() => useRecentTimeseriesTrends([first, second]), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(client.getTrends).toHaveBeenCalledTimes(1);
    expect(client.getTrends).toHaveBeenCalledWith([first, second], {
      from: NOW - CALLOUT_TREND_WINDOW_MS,
      to: NOW,
      granularity: CALLOUT_TREND_GRANULARITY,
    });
    expect(CALLOUT_TREND_GRANULARITY).toBe('30m');
  });

  it('keys the trends by series and says when they were read', async () => {
    const { result } = renderHook(() => useRecentTimeseriesTrends([first, second]), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.data?.fetchedAt).toBe(NOW);
    expect(result.current.data?.trends.get(getTimeseriesKey(first))?.points).toHaveLength(1);
    expect(result.current.data?.trends.has(getTimeseriesKey(second))).toBe(false);
  });

  it('fetches nothing for an empty list', () => {
    const { result } = renderHook(() => useRecentTimeseriesTrends([]), { wrapper });

    expect(result.current.isFetching).toBe(false);
    expect(client.getTrends).not.toHaveBeenCalled();
  });

  it('reports a failed read', async () => {
    vi.mocked(client.getTrends).mockRejectedValue(new Error('no access'));

    const { result } = renderHook(() => useRecentTimeseriesTrends([first]), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('refreshes every 30 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const { result } = renderHook(() => useRecentTimeseriesTrends([first]), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    await vi.advanceTimersByTimeAsync(CALLOUT_SERIES_REFRESH_MS);

    await waitFor(() => expect(client.getTrends).toHaveBeenCalledTimes(2));

    vi.useRealTimers();
  });
});
