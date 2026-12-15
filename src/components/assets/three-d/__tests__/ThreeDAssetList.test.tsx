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
    expect(screen.getByText('Page 1')).toBeInTheDocument();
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
    expect(searchAssets).toHaveBeenCalledWith('pump');
  });

  it('says when a search has more matches than shown, without pages', async () => {
    renderList({ searchAssets: () => Promise.resolve(makeAssetPage([PUMP], null, true)) }, 'pump');

    expect(
      await screen.findByText('Showing the first 100 matches. Refine the search to narrow them.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '3D asset list pagination' })).toBeNull();
  });

  it('pages through the register by cursor, as the list view does', async () => {
    // Arrange
    const listAssets = vi
      .fn<AssetPageService['listAssets']>()
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));
    const { store } = renderList({ listAssets });

    await screen.findByRole('button', { name: /Cooling Water Pump 1/ });

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

    // Assert
    expect(await screen.findByRole('button', { name: /^FLOC-2/ })).toBeVisible();
    expect(screen.getByText('Page 2')).toBeInTheDocument();
    expect(listAssets).toHaveBeenLastCalledWith('cursor-2');
    expect(store.getState().navigationState.assetTableCursors).toEqual(['cursor-2']);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('offers the first page when a later page cannot be read', async () => {
    const listAssets = vi
      .fn<AssetPageService['listAssets']>()
      .mockRejectedValue(new Error('408 Request Timeout'));
    const { store } = renderList({ listAssets }, '', undefined, ['cursor-2']);

    await userEvent.click(await screen.findByRole('button', { name: 'Go to first page' }));

    expect(store.getState().navigationState).not.toHaveProperty('assetTableCursors');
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
  assetTableCursors?: string[],
) {
  const store = makeNavigationStore({
    ...(searchQuery ? { searchQuery } : {}),
    ...(assetTableCursors ? { assetTableCursors } : {}),
  });
  const QueryWrapper = makeQueryClientWrapper();
  const assetService: AssetPageService = {
    listAssets: () => Promise.resolve(makeAssetPage([PUMP, VALVE])),
    searchAssets: () => Promise.resolve(makeAssetPage([])),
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
            <UseAssetsContext.Provider value={{ createAssetService: () => assetService }}>
              <DebounceContext.Provider value={debounce}>{children}</DebounceContext.Provider>
            </UseAssetsContext.Provider>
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
