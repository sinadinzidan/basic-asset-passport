import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem, makeAssetPage } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import { getInstanceKey } from '../../../../../lib/instanceKey';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import type { SceneAssetKeys } from '../../../../../types/scene';
import { NavigationStoreContext } from '../../../../general/useNavigationState';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAssetFeedContext, type AssetFeedService } from '../../../useAssetFeed';
import { UsePlantNamesContext, type PlantNameService } from '../../../usePlantNames';
import {
  UseSceneAssetBranchesContext,
  type SceneAssetBranchService,
} from '../../useSceneAssetBranches';
import { useThreeDAssetListViewModel } from '../useThreeDAssetListViewModel';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: 'Valve' });
const SITE_BRANCH = { ...makeAssetListItem({ externalId: 'SITE', name: 'Site' }), parent: null };
const MOTOR_BRANCH = {
  ...makeAssetListItem({ externalId: 'MOTOR-1', name: 'Motor 1' }),
  parent: { space: SITE_BRANCH.space, externalId: SITE_BRANCH.externalId },
};
const SCENE_ASSETS: SceneAssetKeys = {
  sceneKey: 'scene:a',
  assetKeys: [getInstanceKey(MOTOR_BRANCH)],
  labels: ['Motor 1'],
  isPending: false,
};

describe(useThreeDAssetListViewModel.name, () => {
  let service: AssetFeedService;
  let plants: PlantNameService;
  let store: StoreApi<NavigationStore>;
  let branches: SceneAssetBranchService;

  beforeEach(() => {
    service = {
      findTreeTop: () => Promise.resolve(null),
      listRootAssets: vi.fn(() => Promise.resolve(makeAssetPage([PUMP], 'cursor-2'))),
      searchAssets: vi.fn(() => Promise.resolve(makeAssetPage([VALVE]))),
    };
    plants = { listPlantNames: vi.fn(() => Promise.resolve(['Ruwais', 'Habshan'])) };
    branches = {
      listAssetBranches: vi.fn(() => Promise.resolve([MOTOR_BRANCH, SITE_BRANCH])),
    };
  });

  it('shows the whole register until only the assets in 3D are asked for', async () => {
    const { result } = renderViewModel({}, undefined, SCENE_ASSETS);

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));

    expect(result.current.isThreeDOnly).toBe(false);
    expect(result.current.childrenOf).toBeUndefined();
    expect(branches.listAssetBranches).not.toHaveBeenCalled();
  });

  it('turns the 3D-only tree on and off in the shared navigation state', () => {
    const { result } = renderViewModel({}, undefined, SCENE_ASSETS);

    act(() => result.current.changeThreeDOnly(true));
    expect(store.getState().navigationState.isTwinThreeDOnly).toBe(true);

    act(() => result.current.changeThreeDOnly(false));
    expect(store.getState().navigationState).not.toHaveProperty('isTwinThreeDOnly');
  });

  it('builds the tree from the assets in 3D and their parents, without paging the register', async () => {
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, undefined, SCENE_ASSETS);

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.assets).toEqual([
      expect.objectContaining({ externalId: 'SITE', childCount: 1 }),
    ]);
    expect(result.current.childrenOf?.(SITE_BRANCH)).toEqual([
      expect.objectContaining({ externalId: 'MOTOR-1' }),
    ]);
    expect(service.listRootAssets).not.toHaveBeenCalled();
    expect(result.current.canSeeMore).toBe(false);
  });

  it('searches only the assets of the 3D tree', async () => {
    const { result } = renderViewModel(
      { isTwinThreeDOnly: true, searchQuery: 'motor' },
      undefined,
      SCENE_ASSETS,
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.assets).toEqual([expect.objectContaining({ externalId: 'MOTOR-1' })]);
    expect(result.current.isTree).toBe(false);
    expect(service.searchAssets).not.toHaveBeenCalled();
  });

  it('reads the 3D tree with the plant named like the scene', async () => {
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, 'Ruwais', SCENE_ASSETS);

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(branches.listAssetBranches).toHaveBeenCalledWith(
      expect.any(Array),
      SCENE_ASSETS.labels,
      'Ruwais',
    );
  });

  it('waits for the plants before it reads the 3D tree', () => {
    vi.mocked(plants.listPlantNames).mockReturnValue(new Promise(() => undefined));
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, 'Ruwais', SCENE_ASSETS);

    expect(result.current.isPending).toBe(true);
    expect(branches.listAssetBranches).not.toHaveBeenCalled();
  });

  it('is loading while the 3D model of the scene is read', () => {
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, undefined, {
      ...SCENE_ASSETS,
      isPending: true,
    });

    expect(result.current.isPending).toBe(true);
    expect(branches.listAssetBranches).not.toHaveBeenCalled();
  });

  it('reports a failed read of the 3D tree and retries it', async () => {
    vi.mocked(branches.listAssetBranches)
      .mockRejectedValueOnce(new Error('429 Too Many Requests'))
      .mockResolvedValue([SITE_BRANCH]);
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, undefined, SCENE_ASSETS);

    await waitFor(() => expect(result.current.error?.message).toBe('429 Too Many Requests'));
    act(() => result.current.retry());

    await waitFor(() =>
      expect(result.current.assets).toEqual([expect.objectContaining({ externalId: 'SITE' })]),
    );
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

    expect(service.listRootAssets).toHaveBeenCalledWith({
      pageSize: ASSET_LIST_PAGE_SIZE,
      treeTop: null,
    });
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
    expect(service.listRootAssets).toHaveBeenLastCalledWith({
      cursor: 'cursor-2',
      pageSize: ASSET_LIST_PAGE_SIZE,
      treeTop: null,
    });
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
    expect(result.current.isPlantShown).toBe(false);
    expect(service.listRootAssets).toHaveBeenCalledWith({
      pageSize: ASSET_LIST_PAGE_SIZE,
      plantName: 'Ruwais',
      treeTop: null,
    });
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
    expect(result.current.isPlantShown).toBe(true);
    expect(service.listRootAssets).toHaveBeenCalledWith({
      pageSize: ASSET_LIST_PAGE_SIZE,
      treeTop: null,
    });
  });

  it('lists every asset when the plants cannot be read', async () => {
    vi.mocked(plants.listPlantNames).mockRejectedValue(new Error('403 Forbidden'));

    const { result } = renderViewModel({}, 'Ruwais');

    await waitFor(() => expect(result.current.assets).toEqual([PUMP]));
    expect(result.current.isPlantShown).toBe(true);
    expect(service.listRootAssets).toHaveBeenCalledWith({
      pageSize: ASSET_LIST_PAGE_SIZE,
      treeTop: null,
    });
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

  it('says the register is empty when it has no assets', async () => {
    vi.mocked(service.listRootAssets).mockResolvedValue(makeAssetPage([]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isAssetListEmpty).toBe(true));

    expect(result.current.emptyMessage).toBe('There are no assets in the register.');
  });

  it('names the search when nothing matches it', async () => {
    vi.mocked(service.searchAssets).mockResolvedValue(makeAssetPage([]));
    const { result } = renderViewModel({ searchQuery: 'pump' });

    await waitFor(() => expect(result.current.isAssetListEmpty).toBe(true));

    expect(result.current.emptyMessage).toContain('pump');
  });

  it('says no asset is linked to 3D when the 3D tree is empty', async () => {
    vi.mocked(branches.listAssetBranches).mockResolvedValue([]);
    const { result } = renderViewModel({ isTwinThreeDOnly: true }, undefined, SCENE_ASSETS);

    await waitFor(() => expect(result.current.isAssetListEmpty).toBe(true));

    expect(result.current.emptyMessage).toBe(
      'No register asset is linked to the 3D model of this scene.',
    );
  });

  it('is not empty while it loads or after a failed read', async () => {
    vi.mocked(service.listRootAssets).mockRejectedValue(new Error('408 Request Timeout'));
    const { result } = renderViewModel();

    expect(result.current.isAssetListEmpty).toBe(false);

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.isAssetListEmpty).toBe(false);
  });

  function renderViewModel(
    navigationState: Partial<NavigationState> = {},
    sceneName?: string,
    sceneAssets?: SceneAssetKeys,
  ) {
    store = makeNavigationStore(navigationState);
    const QueryWrapper = makeQueryClientWrapper();
    const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetFeedContext.Provider value={{ createAssetService: () => service }}>
              <UsePlantNamesContext.Provider value={{ createAssetService: () => plants }}>
                <UseSceneAssetBranchesContext.Provider
                  value={{ createAssetService: () => branches }}
                >
                  {children}
                </UseSceneAssetBranchesContext.Provider>
              </UsePlantNamesContext.Provider>
            </UseAssetFeedContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetListViewModel(sceneName, sceneAssets), { wrapper });
  }
});
