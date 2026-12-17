import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import {
  UseSceneAssetBranchesContext,
  type SceneAssetBranchService,
} from '../../../../hooks/assets/three-d/useSceneAssetBranches';
import type { SceneAssetKeys } from '../../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { UseAssetFeedContext, type AssetFeedService } from '../../../../hooks/assets/useAssetFeed';
import {
  UseChildAssetsContext,
  type ChildAssetService,
} from '../../../../hooks/assets/useChildAssets';
import {
  UsePlantNamesContext,
  type PlantNameService,
} from '../../../../hooks/assets/usePlantNames';
import { DebounceContext, type DebounceDeps } from '../../../../hooks/general/useDebouncedCallback';
import { NavigationStoreContext } from '../../../../hooks/general/useNavigationState';
import { getInstanceKey } from '../../../../lib/instanceKey';
import type { AssetIdentifier } from '../../../../types/asset';
import { ThreeDAssetList } from '../ThreeDAssetList';

const PUMP = makeAssetListItem({
  externalId: 'FLOC-1',
  name: 'Cooling Water Pump 1',
  plantName: 'North Plant',
  flocStatus: 'Operating',
});
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: null, plantName: null });
const CHILD = makeAssetListItem({ externalId: 'FLOC-3', name: 'Strainer 1' });
const SECOND_CHILD = makeAssetListItem({ externalId: 'FLOC-4', name: 'Strainer 2' });
const AREA_BRANCH = {
  ...makeAssetListItem({ externalId: 'AREA-1', name: 'Area 1' }),
  parent: null,
};
const MOTOR_BRANCH = {
  ...makeAssetListItem({ externalId: 'MOTOR-1', name: 'Motor 1' }),
  parent: { space: AREA_BRANCH.space, externalId: AREA_BRANCH.externalId },
};
const SCENE_ASSETS: SceneAssetKeys = {
  sceneKey: 'scene:a',
  assetKeys: [getInstanceKey(MOTOR_BRANCH)],
  labels: ['Motor 1'],
  isPending: false,
};

describe(ThreeDAssetList.name, () => {
  it('shows the whole register with the 3D-only switch off', async () => {
    renderList({}, '', undefined, { sceneAssets: SCENE_ASSETS });

    expect(await screen.findByRole('button', { name: /^Cooling Water Pump 1/ })).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Only assets in 3D' })).not.toBeChecked();
  });

  it('shows only the assets in 3D, under their parents, once the switch is on', async () => {
    // Arrange
    const user = userEvent.setup();
    const { store } = renderList({}, '', undefined, { sceneAssets: SCENE_ASSETS });

    await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    // Act
    await user.click(screen.getByRole('switch', { name: 'Only assets in 3D' }));
    await user.click(await screen.findByRole('button', { name: 'Show child assets of Area 1' }));

    // Assert
    expect(store.getState().navigationState.isTwinThreeDOnly).toBe(true);
    expect(screen.queryByRole('button', { name: /^Cooling Water Pump 1/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Motor 1/ })).toBeVisible();
  });

  it('says when no register asset is linked to the 3D model of the scene', async () => {
    renderList({}, '', undefined, {
      sceneAssets: SCENE_ASSETS,
      isThreeDOnly: true,
      branchService: { listAssetBranches: () => Promise.resolve([]) },
    });

    expect(
      await screen.findByText('No register asset is linked to the 3D model of this scene.'),
    ).toBeVisible();
  });

  it('lists the top-level assets with their plant, without functional location or status', async () => {
    renderList();

    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(within(row).queryByText('FLOC-1')).not.toBeInTheDocument();
    expect(within(row).getByText('North Plant')).toBeInTheDocument();
    expect(within(row).queryByText('Operating')).not.toBeInTheDocument();
    expect(within(row).queryByRole('img')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('names an asset without a name by its functional location', async () => {
    renderList();

    const row = await screen.findByRole('button', { name: /^FLOC-2/ });

    expect(within(row).getAllByText('FLOC-2')).toHaveLength(1);
  });

  it('says it is loading the assets', () => {
    renderList({ listRootAssets: () => new Promise(() => undefined) });

    expect(screen.getByText('Loading assets…')).toBeVisible();
  });

  it('shows why the assets could not be read and retries', async () => {
    const listRootAssets = vi
      .fn<AssetFeedService['listRootAssets']>()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makeAssetPage([PUMP]));

    renderList({ listRootAssets });

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /^Cooling Water Pump 1/ })).toBeVisible();
  });

  it('says when the register has no assets', async () => {
    renderList({ listRootAssets: () => Promise.resolve(makeAssetPage([])) });

    expect(await screen.findByText('There are no assets in the register.')).toBeVisible();
  });

  it('says when nothing matches the search', async () => {
    renderList({ searchAssets: () => Promise.resolve(makeAssetPage([])) }, 'zzz');

    expect(await screen.findByText('No assets match “zzz”.')).toBeVisible();
  });

  it('searches once, after typing pauses', async () => {
    // Arrange
    const searchAssets = vi.fn<AssetFeedService['searchAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );
    const { store, flushTimers } = renderList({ searchAssets });

    // Act
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search assets in the register' }),
      'pump',
    );

    // Assert
    expect(store.getState().navigationState.searchQuery).toBeUndefined();
    act(() => flushTimers());
    expect(store.getState().navigationState.searchQuery).toBe('pump');
    await waitFor(() => expect(searchAssets).toHaveBeenCalledTimes(1));
    expect(searchAssets).toHaveBeenCalledWith('pump', undefined);
  });

  it('says when a search has more matches than shown, without pages', async () => {
    renderList({ searchAssets: () => Promise.resolve(makeAssetPage([PUMP], null, true)) }, 'pump');

    expect(
      await screen.findByText('Showing the first 100 matches. Refine the search to narrow them.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('adds the next assets below on see more, read by cursor', async () => {
    // Arrange
    const listRootAssets = vi
      .fn<AssetFeedService['listRootAssets']>()
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));

    renderList({ listRootAssets });
    await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'See more' }));

    // Assert
    expect(await screen.findByRole('button', { name: /^FLOC-2/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /^Cooling Water Pump 1/ })).toBeVisible();
    expect(listRootAssets).toHaveBeenLastCalledWith({
      cursor: 'cursor-2',
      pageSize: 50,
      treeTop: null,
    });
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('keeps the loaded assets and offers a retry when more cannot be read', async () => {
    const listRootAssets = vi
      .fn<AssetFeedService['listRootAssets']>()
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));

    renderList({ listRootAssets });
    await userEvent.click(await screen.findByRole('button', { name: 'See more' }));

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    expect(screen.getByRole('button', { name: /^Cooling Water Pump 1/ })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /^FLOC-2/ })).toBeVisible();
    expect(listRootAssets).toHaveBeenLastCalledWith({
      cursor: 'cursor-2',
      pageSize: 50,
      treeTop: null,
    });
  });

  it('lists only the assets of the plant named like the scene, without repeating the plant', async () => {
    const listRootAssets = vi.fn<AssetFeedService['listRootAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );

    renderList({ listRootAssets }, '', undefined, { sceneName: 'Ruwais' });

    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(screen.queryByText('Ruwais')).not.toBeInTheDocument();
    expect(screen.queryByText('Plant')).not.toBeInTheDocument();
    expect(within(row).queryByText('North Plant')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Plant' })).not.toBeInTheDocument();
    expect(listRootAssets).toHaveBeenCalledWith({
      pageSize: 50,
      plantName: 'Ruwais',
      treeTop: null,
    });
  });

  it('lists every asset when no plant is named like the scene', async () => {
    const listRootAssets = vi.fn<AssetFeedService['listRootAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );

    renderList({ listRootAssets }, '', undefined, { sceneName: 'Offshore platform' });

    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(within(row).getByText('North Plant')).toBeInTheDocument();
    expect(screen.queryByText('All plants')).not.toBeInTheDocument();
    expect(listRootAssets).toHaveBeenCalledWith({ pageSize: 50, treeTop: null });
  });

  it('waits for the plants before it lists the assets', () => {
    const listRootAssets = vi.fn<AssetFeedService['listRootAssets']>();

    renderList({ listRootAssets }, '', undefined, {
      sceneName: 'Ruwais',
      plantService: { listPlantNames: () => new Promise(() => undefined) },
    });

    expect(screen.getByText('Loading assets…')).toBeVisible();
    expect(listRootAssets).not.toHaveBeenCalled();
  });

  it('lists every asset when the plants cannot be read', async () => {
    renderList({}, '', undefined, {
      sceneName: 'Ruwais',
      plantService: { listPlantNames: () => Promise.reject(new Error('403 Forbidden')) },
    });

    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(within(row).getByText('North Plant')).toBeInTheDocument();
  });

  it('expands an asset to list its children below it and saves that', async () => {
    // Arrange
    const listChildAssets = vi.fn<ChildAssetService['listChildAssets']>(() =>
      Promise.resolve(makeAssetPage([CHILD])),
    );
    const { store } = renderList({}, '', undefined, { childService: { listChildAssets } });
    const toggle = await screen.findByRole('button', {
      name: 'Show child assets of Cooling Water Pump 1',
    });

    // Act
    await userEvent.click(toggle);

    // Assert
    const parentRow = toggle.closest('li');

    expect(parentRow).not.toBeNull();
    expect(
      await within(parentRow ?? document.body).findByRole('button', { name: /^Strainer 1/ }),
    ).toBeVisible();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('Hide child assets of Cooling Water Pump 1');
    expect(listChildAssets).toHaveBeenCalledWith(
      { space: PUMP.space, externalId: 'FLOC-1' },
      undefined,
      50,
    );
    expect(store.getState().navigationState.twinExpandedAssets).toHaveLength(1);
  });

  it('expands an asset and finds it in 3D when its row is clicked', async () => {
    // Arrange
    const { store } = renderList();
    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    // Act
    await userEvent.click(row);

    // Assert
    expect(await screen.findByRole('button', { name: /^Strainer 1/ })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Hide child assets of Cooling Water Pump 1' }),
    ).toHaveAttribute('aria-expanded', 'true');
    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: 'FLOC-1',
    });
  });

  it('shows how many child assets an asset has', async () => {
    renderList({
      listRootAssets: () => Promise.resolve(makeAssetPage([{ ...PUMP, childCount: 3 }])),
    });

    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(row).toHaveAccessibleName(expect.stringContaining('3 child assets'));
    expect(within(row).getByText('3')).toBeVisible();
  });

  it('neither offers nor expands an asset without children', async () => {
    // Arrange
    const listChildAssets = vi.fn<ChildAssetService['listChildAssets']>();
    const { store } = renderList(
      { listRootAssets: () => Promise.resolve(makeAssetPage([{ ...PUMP, childCount: 0 }])) },
      '',
      undefined,
      { childService: { listChildAssets } },
    );
    const row = await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    // Act
    await userEvent.click(row);

    // Assert
    expect(screen.queryByRole('button', { name: /child assets of/ })).not.toBeInTheDocument();
    expect(listChildAssets).not.toHaveBeenCalled();
    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: 'FLOC-1',
    });
  });

  it('collapses an expanded asset when its row is clicked again', async () => {
    renderList({}, '', undefined, { expanded: [PUMP] });

    await screen.findByRole('button', { name: /^Strainer 1/ });
    await userEvent.click(screen.getByRole('button', { name: /^Cooling Water Pump 1/ }));

    expect(screen.queryByRole('button', { name: /^Strainer 1/ })).not.toBeInTheDocument();
  });

  it('finds a search match in 3D without expanding it', async () => {
    const { store } = renderList(
      { searchAssets: () => Promise.resolve(makeAssetPage([PUMP])) },
      'pump',
    );

    await userEvent.click(await screen.findByRole('button', { name: /^Cooling Water Pump 1/ }));

    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: 'FLOC-1',
    });
    expect(store.getState().navigationState.twinExpandedAssets).toBeUndefined();
  });

  it('collapses an expanded asset', async () => {
    renderList({}, '', undefined, { expanded: [PUMP] });

    expect(await screen.findByRole('button', { name: /^Strainer 1/ })).toBeVisible();
    await userEvent.click(
      screen.getByRole('button', { name: 'Hide child assets of Cooling Water Pump 1' }),
    );

    expect(screen.queryByRole('button', { name: /^Strainer 1/ })).not.toBeInTheDocument();
  });

  it('says when an expanded asset has no children', async () => {
    renderList({}, '', undefined, {
      expanded: [PUMP],
      childService: { listChildAssets: () => Promise.resolve(makeAssetPage([])) },
    });

    expect(await screen.findByText('No child assets')).toBeVisible();
  });

  it('adds the next children on see more, read by cursor', async () => {
    const listChildAssets = vi
      .fn<ChildAssetService['listChildAssets']>()
      .mockResolvedValueOnce(makeAssetPage([CHILD], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([SECOND_CHILD]));

    renderList({}, '', undefined, { expanded: [PUMP], childService: { listChildAssets } });
    await screen.findByRole('button', { name: /^Strainer 1/ });
    await userEvent.click(screen.getByRole('button', { name: 'See more' }));

    expect(await screen.findByRole('button', { name: /^Strainer 2/ })).toBeVisible();
    expect(listChildAssets).toHaveBeenLastCalledWith(
      { space: PUMP.space, externalId: 'FLOC-1' },
      'cursor-2',
      50,
    );
  });

  it('shows why the children could not be read and retries', async () => {
    const listChildAssets = vi
      .fn<ChildAssetService['listChildAssets']>()
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValue(makeAssetPage([CHILD]));

    renderList({}, '', undefined, { expanded: [PUMP], childService: { listChildAssets } });

    expect(await screen.findByText('The child assets could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /^Strainer 1/ })).toBeVisible();
  });

  it('lists search matches flat, without expanding', async () => {
    renderList({ searchAssets: () => Promise.resolve(makeAssetPage([PUMP])) }, 'pump');

    await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });

    expect(screen.queryByRole('button', { name: /child assets/ })).not.toBeInTheDocument();
  });

  it('finds the clicked asset in 3D', async () => {
    const { store } = renderList();

    await userEvent.click(await screen.findByRole('button', { name: /^Cooling Water Pump 1/ }));

    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: 'FLOC-1',
    });
  });

  it('marks the selected asset', async () => {
    renderList({}, '', { space: PUMP.space, externalId: 'FLOC-1' });

    expect(await screen.findByRole('button', { name: /^Cooling Water Pump 1/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: /^FLOC-2/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('moves into the list with the down arrow', async () => {
    const user = userEvent.setup();

    renderList();
    await screen.findByRole('button', { name: /^Cooling Water Pump 1/ });
    await user.click(screen.getByRole('searchbox', { name: 'Search assets in the register' }));
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('button', { name: /^Cooling Water Pump 1/ })).toHaveFocus();

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('button', { name: /^FLOC-2/ })).toHaveFocus();
  });
});

function renderList(
  service: Partial<AssetFeedService> = {},
  searchQuery = '',
  selectedAsset?: AssetIdentifier,
  {
    sceneName,
    plantService,
    childService,
    branchService,
    sceneAssets,
    isThreeDOnly = false,
    expanded = [],
  }: {
    sceneName?: string;
    plantService?: PlantNameService;
    childService?: ChildAssetService;
    branchService?: SceneAssetBranchService;
    sceneAssets?: SceneAssetKeys;
    isThreeDOnly?: boolean;
    expanded?: AssetIdentifier[];
  } = {},
) {
  const store = makeNavigationStore({
    ...(searchQuery ? { searchQuery } : {}),
    ...(expanded.length > 0 ? { twinExpandedAssets: expanded.map(getInstanceKey) } : {}),
    ...(isThreeDOnly ? { isTwinThreeDOnly: true } : {}),
  });
  const branches: SceneAssetBranchService = branchService ?? {
    listAssetBranches: () => Promise.resolve([MOTOR_BRANCH, AREA_BRANCH]),
  };
  const children: ChildAssetService = childService ?? {
    listChildAssets: () => Promise.resolve(makeAssetPage([CHILD])),
  };
  const QueryWrapper = makeQueryClientWrapper();
  const assetService: AssetFeedService = {
    findTreeTop: () => Promise.resolve(null),
    listRootAssets: () => Promise.resolve(makeAssetPage([PUMP, VALVE])),
    searchAssets: () => Promise.resolve(makeAssetPage([])),
    ...service,
  };
  const plants: PlantNameService = plantService ?? {
    listPlantNames: () => Promise.resolve(['Ruwais', 'Habshan']),
  };
  const timers: Array<() => void> = [];
  const debounce: DebounceDeps = {
    setTimer: (callback: () => void) => {
      timers.push(callback);

      return setTimeout(() => undefined, 0);
    },
    clearTimer: () => {
      timers.length = 0;
    },
  };

  function Wrapper({ children: content }: { children: ReactNode }) {
    return (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetFeedContext.Provider value={{ createAssetService: () => assetService }}>
              <UsePlantNamesContext.Provider value={{ createAssetService: () => plants }}>
                <UseChildAssetsContext.Provider value={{ createAssetService: () => children }}>
                  <UseSceneAssetBranchesContext.Provider
                    value={{ createAssetService: () => branches }}
                  >
                    <DebounceContext.Provider value={debounce}>
                      <TooltipProvider>{content}</TooltipProvider>
                    </DebounceContext.Provider>
                  </UseSceneAssetBranchesContext.Provider>
                </UseChildAssetsContext.Provider>
              </UsePlantNamesContext.Provider>
            </UseAssetFeedContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );
  }

  return {
    store,
    flushTimers: () => timers.splice(0).forEach((run) => run()),
    ...render(
      <ThreeDAssetList
        selectedAsset={selectedAsset}
        sceneName={sceneName}
        sceneAssets={sceneAssets}
      />,
      { wrapper: Wrapper },
    ),
  };
}
