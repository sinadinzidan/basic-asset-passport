import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../__mocks__/assets';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../useAssetClient';
import { UseAssetFeedContext, useAssetFeed, type AssetFeedService } from '../useAssetFeed';

const PAGE_SIZE = 50;
const FIRST = makeAssetListItem({ externalId: 'FLOC-1' });
const SECOND = makeAssetListItem({ externalId: 'FLOC-2' });
const SITE = { space: 'instances', externalId: 'SITE' };

describe(useAssetFeed.name, () => {
  let service: AssetFeedService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = {
      findTreeTop: vi.fn(() => Promise.resolve(null)),
      listRootAssets: vi.fn(() => Promise.resolve(makeAssetPage([FIRST]))),
      searchAssets: vi.fn(() => Promise.resolve(makeAssetPage([SECOND]))),
    };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAssetFeedContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseAssetFeedContext.Provider>
    );
  });

  it('reads the first page of top-level assets without a sort', async () => {
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));

    expect(service.listRootAssets).toHaveBeenCalledWith({ pageSize: PAGE_SIZE, treeTop: null });
    expect(service.searchAssets).not.toHaveBeenCalled();
  });

  it('adds only the next page, read from its cursor, on see more', async () => {
    // Arrange
    vi.mocked(service.listRootAssets)
      .mockResolvedValueOnce(makeAssetPage([FIRST], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([SECOND]));
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));

    // Act
    act(() => result.current.seeMore());

    // Assert
    await waitFor(() => expect(result.current.items).toEqual([FIRST, SECOND]));
    expect(service.listRootAssets).toHaveBeenLastCalledWith({
      cursor: 'cursor-2',
      pageSize: PAGE_SIZE,
      treeTop: null,
    });
    expect(service.listRootAssets).toHaveBeenCalledTimes(2);
    expect(result.current.canSeeMore).toBe(false);
  });

  it('keeps the rows on screen while the next page loads', async () => {
    vi.mocked(service.listRootAssets)
      .mockResolvedValueOnce(makeAssetPage([FIRST], 'cursor-2'))
      .mockReturnValueOnce(new Promise(() => undefined));
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));
    act(() => result.current.seeMore());

    await waitFor(() => expect(result.current.isLoadingMore).toBe(true));
    expect(result.current.items).toEqual([FIRST]);
  });

  it('searches the trimmed text once, without more pages', async () => {
    vi.mocked(service.searchAssets).mockResolvedValue(makeAssetPage([SECOND], null, true));

    const { result } = renderHook(
      () => useAssetFeed({ searchText: ' pump ', pageSize: PAGE_SIZE }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.items).toEqual([SECOND]));
    expect(service.searchAssets).toHaveBeenCalledWith('pump', undefined);
    expect(result.current.isSearchTruncated).toBe(true);
    expect(result.current.canSeeMore).toBe(false);
  });

  it('reads and searches only the assets of the plant', async () => {
    const { result, rerender } = renderHook(
      ({ searchText }) => useAssetFeed({ searchText, pageSize: PAGE_SIZE, plantName: 'Ruwais' }),
      { wrapper, initialProps: { searchText: '' } },
    );

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));
    expect(service.listRootAssets).toHaveBeenCalledWith({
      pageSize: PAGE_SIZE,
      plantName: 'Ruwais',
      treeTop: null,
    });
    expect(service.findTreeTop).toHaveBeenCalledWith('Ruwais');

    rerender({ searchText: 'pump' });

    await waitFor(() => expect(result.current.items).toEqual([SECOND]));
    expect(service.searchAssets).toHaveBeenCalledWith('pump', 'Ruwais');
  });

  it('reads the top level under the parent where the plant hierarchy starts', async () => {
    vi.mocked(service.findTreeTop).mockResolvedValue(SITE);

    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));
    expect(service.listRootAssets).toHaveBeenCalledWith({ pageSize: PAGE_SIZE, treeTop: SITE });
  });

  it('searches without finding the top of the hierarchy', async () => {
    const { result } = renderHook(() => useAssetFeed({ searchText: 'pump', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.items).toEqual([SECOND]));
    expect(service.findTreeTop).not.toHaveBeenCalled();
  });

  it('reports when the top of the hierarchy cannot be found and retries', async () => {
    // Arrange
    vi.mocked(service.findTreeTop)
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValue(null);
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.error?.message).toBe('408 Request Timeout'));
    expect(result.current.isPending).toBe(false);

    // Act
    act(() => result.current.retry());

    // Assert
    await waitFor(() => expect(result.current.items).toEqual([FIRST]));
  });

  it('waits to read until it is ready', () => {
    const { result } = renderHook(
      () => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE, isReady: false }),
      { wrapper },
    );

    expect(result.current.isPending).toBe(true);
    expect(service.listRootAssets).not.toHaveBeenCalled();
  });

  it('retries a failed next page without reading the loaded pages again', async () => {
    // Arrange
    vi.mocked(service.listRootAssets)
      .mockResolvedValueOnce(makeAssetPage([FIRST], 'cursor-2'))
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValueOnce(makeAssetPage([SECOND]));
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));
    act(() => result.current.seeMore());
    await waitFor(() => expect(result.current.error?.message).toBe('408 Request Timeout'));

    // Act
    act(() => result.current.retry());

    // Assert
    await waitFor(() => expect(result.current.items).toEqual([FIRST, SECOND]));
    expect(service.listRootAssets).toHaveBeenCalledTimes(3);
    expect(service.listRootAssets).toHaveBeenLastCalledWith({
      cursor: 'cursor-2',
      pageSize: PAGE_SIZE,
      treeTop: null,
    });
  });

  it('reports a failed first read and retries it', async () => {
    vi.mocked(service.listRootAssets)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(makeAssetPage([FIRST]));
    const { result } = renderHook(() => useAssetFeed({ searchText: '', pageSize: PAGE_SIZE }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));
  });
});
