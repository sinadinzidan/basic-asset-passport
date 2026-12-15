import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { UseAssetListContext, type AssetListService } from '../../../../hooks/assets/useAssetList';
import { DebounceContext, type DebounceDeps } from '../../../../hooks/general/useDebouncedCallback';
import { NavigationStoreContext } from '../../../../hooks/general/useNavigationState';
import type { AssetIdentifier, AssetPage } from '../../../../types/asset';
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
    expect(screen.getByText('2 assets')).toBeInTheDocument();
  });

  it('names an asset without a name by its functional location', async () => {
    renderList();

    const row = await screen.findByRole('button', { name: /^FLOC-2/ });

    expect(within(row).getAllByText('FLOC-2')).toHaveLength(2);
  });

  it('says it is loading the assets', () => {
    renderList({ listAssetsByName: () => new Promise(() => undefined) });

    expect(screen.getByText('Loading assets…')).toBeVisible();
  });

  it('shows why the assets could not be read and retries', async () => {
    const listAssetsByName = vi
      .fn<AssetListService['listAssetsByName']>()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makePage([PUMP]));

    renderList({ listAssetsByName });

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();
  });

  it('says when the register has no assets', async () => {
    renderList({ listAssetsByName: () => Promise.resolve(makePage([])) });

    expect(await screen.findByText('There are no assets in the register.')).toBeVisible();
  });

  it('says when nothing matches the search', async () => {
    renderList({ searchAssets: () => Promise.resolve(makePage([])) }, 'zzz');

    expect(await screen.findByText('No assets match “zzz”.')).toBeVisible();
  });

  it('searches once, after typing pauses', async () => {
    // Arrange
    const searchAssets = vi.fn<AssetListService['searchAssets']>(() =>
      Promise.resolve(makePage([PUMP])),
    );
    const { store, flushTimers } = renderList({ searchAssets });

    // Act
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search assets in the register' }),
      'pump',
    );

    // Assert
    expect(store.getState().navigationState.twinAssetSearch).toBeUndefined();
    act(() => flushTimers());
    expect(store.getState().navigationState.twinAssetSearch).toBe('pump');
    await waitFor(() => expect(searchAssets).toHaveBeenCalledTimes(1));
    expect(searchAssets).toHaveBeenCalledWith('pump');
  });

  it('does not offer more rows for a search', async () => {
    renderList(
      { searchAssets: () => Promise.resolve({ items: [PUMP], hasMore: true, nextCursor: null }) },
      'pump',
    );

    expect(await screen.findByText('First 1 matches')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more assets' })).not.toBeInTheDocument();
  });

  it('offers more assets when the register has more', async () => {
    const listAssetsByName = vi
      .fn<AssetListService['listAssetsByName']>()
      .mockResolvedValueOnce(makePage([PUMP], true))
      .mockResolvedValueOnce(makePage([VALVE]));

    renderList({ listAssetsByName });
    expect(await screen.findByText('First 1 assets, sorted by name')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show more assets' }));

    expect(await screen.findByText('2 assets')).toBeInTheDocument();
    expect(listAssetsByName).toHaveBeenLastCalledWith(50, {
      name: 'Cooling Water Pump 1',
      externalId: 'FLOC-1',
    });
    expect(screen.queryByRole('button', { name: 'Show more assets' })).not.toBeInTheDocument();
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
  service: Partial<AssetListService> = {},
  twinAssetSearch = '',
  selectedAsset?: AssetIdentifier,
) {
  const store = makeNavigationStore(twinAssetSearch ? { twinAssetSearch } : {});
  const QueryWrapper = makeQueryClientWrapper();
  const assetService: AssetListService = {
    listAssetsByName: () => Promise.resolve(makePage([PUMP, VALVE])),
    searchAssets: () => Promise.resolve(makePage([])),
    ...service,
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
            <UseAssetListContext.Provider value={{ createAssetService: () => assetService }}>
              <DebounceContext.Provider value={debounce}>{children}</DebounceContext.Provider>
            </UseAssetListContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );
  }

  return {
    store,
    flushTimers: () => timers.splice(0).forEach((run) => run()),
    ...render(<ThreeDAssetList selectedAsset={selectedAsset} />, { wrapper: Wrapper }),
  };
}

function makePage(items: AssetPage['items'], hasMore = false): AssetPage {
  return { items, nextCursor: null, hasMore };
}
