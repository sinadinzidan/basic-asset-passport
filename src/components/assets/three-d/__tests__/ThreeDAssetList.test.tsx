import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { UseAssetsContext, type AssetPageService } from '../../../../hooks/assets/useAssets';
import {
  UsePlantNamesContext,
  type PlantNameService,
} from '../../../../hooks/assets/usePlantNames';
import { DebounceContext, type DebounceDeps } from '../../../../hooks/general/useDebouncedCallback';
import { NavigationStoreContext } from '../../../../hooks/general/useNavigationState';
import type { AssetIdentifier } from '../../../../types/asset';
import { ThreeDAssetList } from '../ThreeDAssetList';

const PUMP = makeAssetListItem({
  externalId: 'FLOC-1',
  name: 'Cooling Water Pump 1',
  plantName: 'North Plant',
  flocStatus: 'Operating',
});
const VALVE = makeAssetListItem({ externalId: 'FLOC-2', name: null, plantName: null });

describe(ThreeDAssetList.name, () => {
  it('lists register assets with functional location, plant and status', async () => {
    renderList();

    const row = await screen.findByRole('button', { name: /Cooling Water Pump 1/ });

    expect(within(row).getByText('FLOC-1 · North Plant')).toBeInTheDocument();
    expect(within(row).getByText('Operating')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('names an asset without a name by its functional location', async () => {
    renderList();

    const row = await screen.findByRole('button', { name: /^FLOC-2/ });

    expect(within(row).getAllByText('FLOC-2')).toHaveLength(2);
  });

  it('says it is loading the assets', () => {
    renderList({ listAssets: () => new Promise(() => undefined) });

    expect(screen.getByText('Loading assets…')).toBeVisible();
  });

  it('shows why the assets could not be read and retries', async () => {
    const listAssets = vi
      .fn<AssetPageService['listAssets']>()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makeAssetPage([PUMP]));

    renderList({ listAssets });

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();
  });

  it('says when the register has no assets', async () => {
    renderList({ listAssets: () => Promise.resolve(makeAssetPage([])) });

    expect(await screen.findByText('There are no assets in the register.')).toBeVisible();
  });

  it('says when nothing matches the search', async () => {
    renderList({ searchAssets: () => Promise.resolve(makeAssetPage([])) }, 'zzz');

    expect(await screen.findByText('No assets match “zzz”.')).toBeVisible();
  });

  it('searches once, after typing pauses', async () => {
    // Arrange
    const searchAssets = vi.fn<AssetPageService['searchAssets']>(() =>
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
    const listAssets = vi
      .fn<AssetPageService['listAssets']>()
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));

    renderList({ listAssets });
    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'See more' }));

    // Assert
    expect(await screen.findByRole('button', { name: /^FLOC-2/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();
    expect(listAssets).toHaveBeenLastCalledWith('cursor-2', 50, undefined);
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('keeps the loaded assets and offers a retry when more cannot be read', async () => {
    const listAssets = vi
      .fn<AssetPageService['listAssets']>()
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));

    renderList({ listAssets });
    await userEvent.click(await screen.findByRole('button', { name: 'See more' }));

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    expect(screen.getByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /^FLOC-2/ })).toBeVisible();
    expect(listAssets).toHaveBeenLastCalledWith('cursor-2', 50, undefined);
  });

  it('selects the plant named like the scene and lists only its assets', async () => {
    const listAssets = vi.fn<AssetPageService['listAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );

    renderList({ listAssets }, '', undefined, { sceneName: 'Ruwais' });

    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });
    expect(screen.getByRole('combobox', { name: 'Plant' })).toHaveTextContent('Ruwais');
    expect(listAssets).toHaveBeenCalledWith(undefined, 50, 'Ruwais');
  });

  it('lists the assets of the plant picked from the list', async () => {
    // Arrange
    const listAssets = vi.fn<AssetPageService['listAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );
    const { store } = renderList({ listAssets }, '', undefined, { sceneName: 'Ruwais' });

    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });

    // Act
    await userEvent.click(screen.getByRole('combobox', { name: 'Plant' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Habshan' }));

    // Assert
    expect(store.getState().navigationState.twinPlant).toBe('Habshan');
    await waitFor(() => expect(listAssets).toHaveBeenLastCalledWith(undefined, 50, 'Habshan'));
  });

  it('lists every asset when all plants are picked', async () => {
    const listAssets = vi.fn<AssetPageService['listAssets']>(() =>
      Promise.resolve(makeAssetPage([PUMP])),
    );

    renderList({ listAssets }, '', undefined, { sceneName: 'Ruwais' });
    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });
    await userEvent.click(screen.getByRole('combobox', { name: 'Plant' }));
    await userEvent.click(await screen.findByRole('option', { name: 'All plants' }));

    await waitFor(() => expect(listAssets).toHaveBeenLastCalledWith(undefined, 50, undefined));
    expect(screen.getByRole('combobox', { name: 'Plant' })).toHaveTextContent('All plants');
  });

  it('disables the plant picker and says so while the plants load', () => {
    renderList({}, '', undefined, {
      plantService: { listPlantNames: () => new Promise(() => undefined) },
    });

    const picker = screen.getByRole('combobox', { name: 'Plant' });

    expect(picker).toHaveTextContent('Loading plants…');
    expect(picker).toBeDisabled();
  });

  it('lists every asset with a disabled picker when the plants cannot be read', async () => {
    renderList({}, '', undefined, {
      sceneName: 'Ruwais',
      plantService: { listPlantNames: () => Promise.reject(new Error('403 Forbidden')) },
    });

    expect(await screen.findByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();
    const picker = screen.getByRole('combobox', { name: 'Plant' });

    expect(picker).toHaveTextContent('Plants unavailable');
    expect(picker).toBeDisabled();
  });

  it('finds the clicked asset in 3D', async () => {
    const { store } = renderList();

    await userEvent.click(await screen.findByRole('button', { name: /Cooling Water Pump 1/ }));

    expect(store.getState().navigationState.threeDAsset).toEqual({
      space: PUMP.space,
      externalId: 'FLOC-1',
    });
  });

  it('marks the selected asset', async () => {
    renderList({}, '', { space: PUMP.space, externalId: 'FLOC-1' });

    expect(await screen.findByRole('button', { name: /Cooling Water Pump 1/ })).toHaveAttribute(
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
    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });
    await user.click(screen.getByRole('searchbox', { name: 'Search assets in the register' }));
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('button', { name: /Cooling Water Pump 1/ })).toHaveFocus();

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('button', { name: /^FLOC-2/ })).toHaveFocus();
  });
});

function renderList(
  service: Partial<AssetPageService> = {},
  searchQuery = '',
  selectedAsset?: AssetIdentifier,
  { sceneName, plantService }: { sceneName?: string; plantService?: PlantNameService } = {},
) {
  const store = makeNavigationStore(searchQuery ? { searchQuery } : {});
  const QueryWrapper = makeQueryClientWrapper();
  const assetService: AssetPageService = {
    listAssets: () => Promise.resolve(makeAssetPage([PUMP, VALVE])),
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

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetsContext.Provider value={{ createAssetService: () => assetService }}>
              <UsePlantNamesContext.Provider value={{ createAssetService: () => plants }}>
                <DebounceContext.Provider value={debounce}>{children}</DebounceContext.Provider>
              </UsePlantNamesContext.Provider>
            </UseAssetsContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );
  }

  return {
    store,
    flushTimers: () => timers.splice(0).forEach((run) => run()),
    ...render(<ThreeDAssetList selectedAsset={selectedAsset} sceneName={sceneName} />, {
      wrapper: Wrapper,
    }),
  };
}
