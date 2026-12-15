import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem, makeAssetPage } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetsContext, type AssetPageService } from '../../../useAssets';
import { useThreeDAssetListViewModel } from '../useThreeDAssetListViewModel';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: 'Valve' });

describe(useThreeDAssetListViewModel.name, () => {
  let service: AssetPageService;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    service = {
      listAssets: vi.fn(() => Promise.resolve(makeAssetPage([PUMP], 'cursor-2'))),
      searchAssets: vi.fn(() => Promise.resolve(makeAssetPage([VALVE]))),
    };
  });

  it('is loading the register assets first', () => {
    vi.mocked(service.listAssets).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.isPending).toBe(true);
    expect(result.current.assets).toEqual([]);
  });

  it('lists the first page of the register, as the list view does', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));

    expect(service.listAssets).toHaveBeenCalledWith(undefined);
    expect(result.current.pageNumber).toBe(1);
    expect(result.current.hasNextPage).toBe(true);
  });

  it('reads the next page from its cursor and saves the page', async () => {
    // Arrange
    vi.mocked(service.listAssets)
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.hasNextPage).toBe(true));

    // Act
    act(() => result.current.goToNextPage());

    // Assert
    await waitFor(() => expect(result.current.assets).toEqual([VALVE]));
    expect(service.listAssets).toHaveBeenLastCalledWith('cursor-2');
    expect(result.current.pageNumber).toBe(2);
    expect(store.getState().navigationState.assetTableCursors).toEqual(['cursor-2']);
  });

  it('searches with the register search and saves a new one', async () => {
    const { result } = renderViewModel({ searchQuery: 'valve' });

    await waitFor(() => expect(result.current.assets).toEqual([VALVE]));
    expect(service.searchAssets).toHaveBeenCalledWith('valve');
    expect(result.current.isSearching).toBe(true);

    act(() => result.current.changeSearchQuery('pump'));

    expect(store.getState().navigationState.searchQuery).toBe('pump');
  });

  it('finds the chosen asset in 3D', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toHaveLength(1));
    act(() => result.current.findAsset(PUMP));

    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: PUMP.externalId,
    });
  });

  it('reports a failed read and retries it', async () => {
    vi.mocked(service.listAssets)
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValue(makeAssetPage([PUMP]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.error?.message).toBe('408 Request Timeout'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
  });

  function renderViewModel(navigationState: Partial<NavigationState> = {}) {
    store = makeNavigationStore(navigationState);
    const QueryWrapper = makeQueryClientWrapper();
    const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetsContext.Provider value={{ createAssetService: () => service }}>
              {children}
            </UseAssetsContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetListViewModel(), { wrapper });
  }
});
