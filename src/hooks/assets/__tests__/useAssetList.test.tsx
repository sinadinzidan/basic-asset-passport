import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../__mocks__/assets';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import type { AssetPage } from '../../../types/asset';
import { AssetClientContext } from '../useAssetClient';
import { useAssetList, UseAssetListContext, type AssetListService } from '../useAssetList';

const PAGE_SIZE = 20;
const FIRST = makeAssetListItem({ externalId: 'FLOC-1' });
const SECOND = makeAssetListItem({ externalId: 'FLOC-2' });

describe(useAssetList.name, () => {
  let service: AssetListService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = {
      listAssetsByName: vi.fn(() => Promise.resolve(makePage([FIRST]))),
      searchAssets: vi.fn(() => Promise.resolve(makePage([SECOND]))),
    };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAssetListContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseAssetListContext.Provider>
    );
  });

  it('reads the first page sorted by name without a search', async () => {
    const { result } = renderHook(() => useAssetList('', PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));

    expect(service.listAssetsByName).toHaveBeenCalledWith(PAGE_SIZE, undefined);
    expect(service.searchAssets).not.toHaveBeenCalled();
  });

  it('reads only the rows after the last one shown when more are shown', async () => {
    // Arrange
    vi.mocked(service.listAssetsByName)
      .mockResolvedValueOnce(makePage([FIRST], true))
      .mockResolvedValueOnce(makePage([SECOND]));
    const { result } = renderHook(() => useAssetList('', PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.canShowMore).toBe(true));

    // Act
    act(() => result.current.showMore());

    // Assert
    await waitFor(() => expect(result.current.items).toEqual([FIRST, SECOND]));
    expect(service.listAssetsByName).toHaveBeenLastCalledWith(PAGE_SIZE, {
      name: FIRST.name,
      externalId: 'FLOC-1',
    });
    expect(service.listAssetsByName).toHaveBeenCalledTimes(2);
    expect(result.current.canShowMore).toBe(false);
  });

  it('keeps the rows on screen while the next page loads', async () => {
    vi.mocked(service.listAssetsByName)
      .mockResolvedValueOnce(makePage([FIRST], true))
      .mockReturnValueOnce(new Promise(() => undefined));
    const { result } = renderHook(() => useAssetList('', PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.canShowMore).toBe(true));
    act(() => result.current.showMore());

    await waitFor(() => expect(result.current.isLoadingMore).toBe(true));
    expect(result.current.items).toEqual([FIRST]);
  });

  it('searches the trimmed text once, without more pages', async () => {
    vi.mocked(service.searchAssets).mockResolvedValue({
      items: [SECOND],
      hasMore: true,
      nextCursor: null,
    });

    const { result } = renderHook(() => useAssetList(' pump ', PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.items).toEqual([SECOND]));
    expect(service.searchAssets).toHaveBeenCalledWith('pump');
    expect(result.current.hasMore).toBe(true);
    expect(result.current.canShowMore).toBe(false);
  });

  it('does not show the rows of another search while it loads', async () => {
    const { result, rerender } = renderHook(({ search }) => useAssetList(search, PAGE_SIZE), {
      wrapper,
      initialProps: { search: '' },
    });

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    vi.mocked(service.searchAssets).mockReturnValue(new Promise(() => undefined));
    rerender({ search: 'valve' });

    expect(result.current.items).toEqual([]);
    expect(result.current.isPending).toBe(true);
  });

  it('reports a failed read', async () => {
    vi.mocked(service.listAssetsByName).mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useAssetList('', PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('boom');
  });
});

function makePage(items: AssetPage['items'], hasMore = false): AssetPage {
  return { items, nextCursor: null, hasMore };
}
