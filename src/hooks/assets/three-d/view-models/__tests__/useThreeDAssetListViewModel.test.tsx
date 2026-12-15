import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem, makeAssetPage } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { ALL_PLANTS_LABEL, ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import { getInstanceKey } from '../../../../../lib/instanceKey';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetFeedContext, type AssetFeedService } from '../../../useAssetFeed';
import { UsePlantNamesContext, type PlantNameService } from '../../../usePlantNames';
import { useThreeDAssetListViewModel } from '../useThreeDAssetListViewModel';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: 'Valve' });

describe(useThreeDAssetListViewModel.name, () => {
  let service: AssetFeedService;
  let plants: PlantNameService;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    service = {
      findTreeTop: () => Promise.resolve(null),
      listRootAssets: vi.fn(() => Promise.resolve(makeAssetPage([PUMP], 'cursor-2'))),
      searchAssets: vi.fn(() => Promise.resolve(makeAssetPage([VALVE]))),
    };
    plants = { listPlantNames: vi.fn(() => Promise.resolve(['Ruwais', 'Habshan'])) };
  });

  it('is loading the register assets first', () => {
    vi.mocked(service.listRootAssets).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.isPending).toBe(true);
    expect(result.current.assets).toEqual([]);
  });

  it('lists the first page of top-level assets by cursor, without a sort', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));

    expect(service.listRootAssets).toHaveBeenCalledWith(
      undefined,
      ASSET_LIST_PAGE_SIZE,
      undefined,
      null,
    );
    expect(result.current.canSeeMore).toBe(true);
  });

  it('adds the next page below on see more', async () => {
    // Arrange
    vi.mocked(service.listRootAssets)
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));

    // Act
    act(() => result.current.seeMore());

    // Assert
    await waitFor(() => expect(result.current.assets).toEqual([PUMP, VALVE]));
    expect(service.listRootAssets).toHaveBeenLastCalledWith(
      'cursor-2',
      ASSET_LIST_PAGE_SIZE,
      undefined,
      null,
    );
  });

  it('searches with the register search and saves a new one', async () => {
    const { result } = renderViewModel({ searchQuery: 'valve' });

    await waitFor(() => expect(result.current.assets).toEqual([VALVE]));
    expect(service.searchAssets).toHaveBeenCalledWith('valve', undefined);
    expect(result.current.isSearching).toBe(true);

    act(() => result.current.changeSearchQuery('pump'));

    expect(store.getState().navigationState.searchQuery).toBe('pump');
  });

  it('lists the plants and the assets of the plant named like the scene', async () => {
    const { result } = renderViewModel({}, 'RUWAIS');

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    expect(result.current.plantLabel).toBe('Ruwais');
    expect(service.listRootAssets).toHaveBeenCalledWith(
      undefined,
      ASSET_LIST_PAGE_SIZE,
      'Ruwais',
      null,
    );
  });

  it('waits for the plants before it reads the assets of the scene', () => {
    vi.mocked(plants.listPlantNames).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel({}, 'Ruwais');

    expect(result.current.isPending).toBe(true);
    expect(service.listRootAssets).not.toHaveBeenCalled();
  });

  it('lists every asset when no plant is named like the scene', async () => {
    const { result } = renderViewModel({}, 'Offshore platform');

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    expect(result.current.plantLabel).toBe(ALL_PLANTS_LABEL);
    expect(service.listRootAssets).toHaveBeenCalledWith(
      undefined,
      ASSET_LIST_PAGE_SIZE,
      undefined,
      null,
    );
  });

  it('lists every asset when the plants cannot be read', async () => {
    vi.mocked(plants.listPlantNames).mockRejectedValue(new Error('403 Forbidden'));

    const { result } = renderViewModel({}, 'Ruwais');

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    expect(result.current.plantLabel).toBe(ALL_PLANTS_LABEL);
    expect(service.listRootAssets).toHaveBeenCalledWith(
      undefined,
      ASSET_LIST_PAGE_SIZE,
      undefined,
      null,
    );
  });

  it('shows the top-level assets as a tree and search matches as a flat list', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    expect(result.current.isTree).toBe(true);

    act(() => result.current.changeSearchQuery('valve'));

    await waitFor(() => expect(result.current.assets).toEqual([VALVE]));
    expect(result.current.isTree).toBe(false);
  });

  it('expands and collapses an asset and saves it with the view', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    act(() => result.current.toggleAsset(PUMP));

    expect(result.current.isExpanded(PUMP)).toBe(true);
    expect(store.getState().navigationState.twinExpandedAssets).toEqual([getInstanceKey(PUMP)]);

    act(() => result.current.toggleAsset(PUMP));

    expect(result.current.isExpanded(PUMP)).toBe(false);
  });

  it('restores the expanded assets of a shared view', () => {
    const { result } = renderViewModel({ twinExpandedAssets: [getInstanceKey(VALVE)] });

    expect(result.current.isExpanded(VALVE)).toBe(true);
    expect(result.current.isExpanded(PUMP)).toBe(false);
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
    vi.mocked(service.listRootAssets)
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValue(makeAssetPage([PUMP]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.error?.message).toBe('408 Request Timeout'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
  });

  function renderViewModel(navigationState: Partial<NavigationState> = {}, sceneName?: string) {
    store = makeNavigationStore(navigationState);
    const QueryWrapper = makeQueryClientWrapper();
    const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetFeedContext.Provider value={{ createAssetService: () => service }}>
              <UsePlantNamesContext.Provider value={{ createAssetService: () => plants }}>
                {children}
              </UsePlantNamesContext.Provider>
            </UseAssetFeedContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetListViewModel(sceneName), { wrapper });
  }
});
