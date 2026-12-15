import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import type { AssetService } from '../../../../../services/assets/asset';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetListContext } from '../../../useAssetList';
import { useThreeDAssetListViewModel } from '../useThreeDAssetListViewModel';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump' });

describe(useThreeDAssetListViewModel.name, () => {
  let listAssetsByName: AssetService['listAssetsByName'];
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    listAssetsByName = vi.fn(() => Promise.resolve(makeLimitedList([PUMP], true)));
  });

  it('is loading the register assets first', () => {
    vi.mocked(listAssetsByName).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.isPending).toBe(true);
    expect(result.current.assets).toEqual([]);
  });

  it('lists the first page of register assets and says there are more', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));

    expect(result.current.hasMore).toBe(true);
    expect(listAssetsByName).toHaveBeenCalledWith(ASSET_LIST_PAGE_SIZE, '');
  });

  it('reads a longer list on show more', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toHaveLength(1));
    act(() => result.current.showMore());

    await waitFor(() =>
      expect(listAssetsByName).toHaveBeenCalledWith(2 * ASSET_LIST_PAGE_SIZE, ''),
    );
  });

  it('searches with the saved search and saves a new one', async () => {
    const { result } = renderViewModel({ twinAssetSearch: 'pump' });

    await waitFor(() =>
      expect(listAssetsByName).toHaveBeenCalledWith(ASSET_LIST_PAGE_SIZE, 'pump'),
    );
    expect(result.current.search).toBe('pump');

    act(() => result.current.changeSearch('valve'));

    expect(store.getState().navigationState.twinAssetSearch).toBe('valve');
  });

  it('starts a new search from the first page', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toHaveLength(1));
    act(() => result.current.showMore());
    act(() => result.current.changeSearch('valve'));

    await waitFor(() =>
      expect(listAssetsByName).toHaveBeenLastCalledWith(ASSET_LIST_PAGE_SIZE, 'valve'),
    );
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
    vi.mocked(listAssetsByName)
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makeLimitedList([PUMP]));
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
            <UseAssetListContext.Provider
              value={{ createAssetService: () => ({ listAssetsByName }) }}
            >
              {children}
            </UseAssetListContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetListViewModel(), { wrapper });
  }
});
