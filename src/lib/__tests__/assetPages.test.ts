import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../__mocks__/assets';
import type { AssetPage } from '../../types/asset';
import { toAssetPagesState } from '../assetPages';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-2' });

describe(toAssetPagesState.name, () => {
  it('joins the loaded pages in order', () => {
    const state = toAssetPagesState(
      makeQuery({ pages: [makeAssetPage([PUMP], 'cursor-2'), makeAssetPage([VALVE])] }),
    );

    expect(state.items).toEqual([PUMP, VALVE]);
  });

  it('has no items before the first page', () => {
    expect(toAssetPagesState(makeQuery()).items).toEqual([]);
  });

  it('retries a failed next page when pages are loaded', () => {
    const query = makeQuery({ pages: [makeAssetPage([PUMP], 'cursor-2')] });

    toAssetPagesState(query).retry();

    expect(query.fetchNextPage).toHaveBeenCalled();
    expect(query.refetch).not.toHaveBeenCalled();
  });

  it('reads again when the first page failed', () => {
    const query = makeQuery();

    toAssetPagesState(query).retry();

    expect(query.refetch).toHaveBeenCalled();
    expect(query.fetchNextPage).not.toHaveBeenCalled();
  });
});

function makeQuery(
  data?: Pick<InfiniteData<AssetPage>, 'pages'>,
): UseInfiniteQueryResult<InfiniteData<AssetPage>> {
  const query: Partial<UseInfiniteQueryResult<InfiniteData<AssetPage>>> = {
    data: data ? { pages: data.pages, pageParams: [] } : undefined,
    hasNextPage: false,
    isFetchingNextPage: false,
    error: null,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
  };

  return query as UseInfiniteQueryResult<InfiniteData<AssetPage>>;
}
