import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import type { AssetPage } from '../../../../../types/asset';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetListContext, type AssetListService } from '../../../useAssetList';
import { useThreeDAssetListViewModel } from '../useThreeDAssetListViewModel';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: 'Valve' });

describe(useThreeDAssetListViewModel.name, () => {
  let service: AssetListService;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    service = {
      listAssetsByName: vi.fn(() => Promise.resolve(makePage([PUMP], true))),
      searchAssets: vi.fn(() => Promise.resolve(makePage([VALVE]))),
    };
  });

  it('is loading the register assets first', () => {
    vi.mocked(service.listAssetsByName).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.isPending).toBe(true);
    expect(result.current.assets).toEqual([]);
  });

  it('lists the first page of register assets and says there are more', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));

    expect(result.current.hasMore).toBe(true);
    expect(result.current.canShowMore).toBe(true);
    expect(service.listAssetsByName).toHaveBeenCalledWith(ASSET_LIST_PAGE_SIZE, undefined);
  });

  it('reads the rows after the last one shown on show more', async () => {
    vi.mocked(service.listAssetsByName)
      .mockResolvedValueOnce(makePage([PUMP], true))
      .mockResolvedValueOnce(makePage([VALVE]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toHaveLength(1));
    act(() => result.current.showMore());

    await waitFor(() => expect(result.current.assets).toEqual([PUMP, VALVE]));
    expect(service.listAssetsByName).toHaveBeenLastCalledWith(ASSET_LIST_PAGE_SIZE, {
      name: 'Pump',
      externalId: 'FLOC-1',
    });
  });

  it('searches with the saved search and saves a new one', async () => {
    const { result } = renderViewModel({ twinAssetSearch: 'pump' });

    await waitFor(() => expect(result.current.assets).toEqual([VALVE]));
    expect(service.searchAssets).toHaveBeenCalledWith('pump');
    expect(result.current.search).toBe('pump');

    act(() => result.current.changeSearch('valve'));

    expect(store.getState().navigationState.twinAssetSearch).toBe('valve');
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
    vi.mocked(service.listAssetsByName)
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makePage([PUMP]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.error?.message).toBe('403 Forbidden'));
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
            <UseAssetListContext.Provider value={{ createAssetService: () => service }}>
              {children}
            </UseAssetListContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetListViewModel(), { wrapper });
  }
});

function makePage(items: AssetPage['items'], hasMore = false): AssetPage {
  return { items, nextCursor: null, hasMore };
}
