import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import {
  CALLOUT_SERIES_REFRESH_MS,
  CALLOUT_TREND_GRANULARITY,
  CALLOUT_TREND_QUERY_OPTIONS,
  CALLOUT_TREND_WINDOW_MS,
} from '../../../../constants/threeD';
import { TREND_GRANULARITY, TREND_WINDOW_MS } from '../../../../constants/timeseries';
import { getTimeseriesKey } from '../../../../lib/timeseriesProperties';
import type { TimeseriesContextType } from '../../../../types/timeseries';
import { TimeseriesClientContext } from '../useTimeseriesClient';
import { useTimeseriesTrends, UseTimeseriesTrendsContext } from '../useTimeseriesTrends';

const NOW = 1_800_000_000_000;
const first = { space: 'ts', externalId: 'PI.1' };
const second = { space: 'ts', externalId: 'PI.2' };

describe(useTimeseriesTrends.name, () => {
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

  it('reads the last 6 months of the series in one batch', async () => {
    const { result } = renderHook(() => useTimeseriesTrends([first, second]), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(client.getTrends).toHaveBeenCalledTimes(1);
    expect(client.getTrends).toHaveBeenCalledWith([first, second], {
      from: NOW - TREND_WINDOW_MS,
      to: NOW,
      granularity: TREND_GRANULARITY,
    });
  });

  it('keys the trends by series and says when they were read', async () => {
    const { result } = renderHook(() => useTimeseriesTrends([first, second]), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.data?.fetchedAt).toBe(NOW);
    expect(result.current.data?.trends.get(getTimeseriesKey(first))).toEqual({
      ...first,
      points: [{ timestamp: NOW - 1000, value: 4 }],
    });
    expect(result.current.data?.trends.has(getTimeseriesKey(second))).toBe(false);
  });

  it('reads the window and granularity it is given', async () => {
    const { result } = renderHook(
      () => useTimeseriesTrends([first, second], CALLOUT_TREND_QUERY_OPTIONS),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(client.getTrends).toHaveBeenCalledWith([first, second], {
      from: NOW - CALLOUT_TREND_WINDOW_MS,
      to: NOW,
      granularity: CALLOUT_TREND_GRANULARITY,
    });
  });

  it('refreshes on the interval it is given', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const { result } = renderHook(() => useTimeseriesTrends([first], CALLOUT_TREND_QUERY_OPTIONS), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    await vi.advanceTimersByTimeAsync(CALLOUT_SERIES_REFRESH_MS);

    await waitFor(() => expect(client.getTrends).toHaveBeenCalledTimes(2));

    vi.useRealTimers();
  });

  it('fetches nothing for an empty list', () => {
    const { result } = renderHook(() => useTimeseriesTrends([]), { wrapper });

    expect(result.current.isFetching).toBe(false);
    expect(client.getTrends).not.toHaveBeenCalled();
  });

  it('reports a failed read', async () => {
    vi.mocked(client.getTrends).mockRejectedValue(new Error('no access'));

    const { result } = renderHook(() => useTimeseriesTrends([first]), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
