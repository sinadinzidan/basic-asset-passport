import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { UseAssetListContext } from '../../../../hooks/assets/useAssetList';
import { NavigationStoreContext } from '../../../../hooks/general/useNavigationState';
import type { AssetService } from '../../../../services/assets/asset';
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
      .fn<AssetService['listAssetsByName']>()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(makeLimitedList([PUMP]));

    renderList({ listAssetsByName });

    expect(await screen.findByText('The assets could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /Cooling Water Pump 1/ })).toBeVisible();
  });

  it('says when the register has no assets', async () => {
    renderList({ listAssetsByName: () => Promise.resolve(makeLimitedList([])) });

    expect(await screen.findByText('There are no assets in the register.')).toBeVisible();
  });

  it('says when nothing matches the search', async () => {
    renderList({ listAssetsByName: () => Promise.resolve(makeLimitedList([])) }, 'zzz');

    expect(await screen.findByText('No assets match “zzz”.')).toBeVisible();
  });

  it('saves what is typed in the search', async () => {
    const { store } = renderList();

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search assets in the register' }),
      'p',
    );

    expect(store.getState().navigationState.twinAssetSearch).toBe('p');
  });

  it('offers more assets when the register has more', async () => {
    const listAssetsByName = vi.fn<AssetService['listAssetsByName']>(() =>
      Promise.resolve(makeLimitedList([PUMP], true)),
    );

    renderList({ listAssetsByName });
    await userEvent.click(await screen.findByRole('button', { name: 'Show more assets' }));

    await waitFor(() => expect(listAssetsByName).toHaveBeenCalledWith(100, ''));
    expect(screen.getByText('First 1 assets, sorted by name')).toBeInTheDocument();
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
  service: Partial<Pick<AssetService, 'listAssetsByName'>> = {},
  twinAssetSearch = '',
  selectedAsset?: AssetIdentifier,
) {
  const store = makeNavigationStore(twinAssetSearch ? { twinAssetSearch } : {});
  const QueryWrapper = makeQueryClientWrapper();
  const assetService = {
    listAssetsByName: () => Promise.resolve(makeLimitedList([PUMP, VALVE])),
    ...service,
  };

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryWrapper>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetListContext.Provider value={{ createAssetService: () => assetService }}>
              {children}
            </UseAssetListContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryWrapper>
    );
  }

  return {
    store,
    ...render(<ThreeDAssetList selectedAsset={selectedAsset} />, { wrapper: Wrapper }),
  };
}
