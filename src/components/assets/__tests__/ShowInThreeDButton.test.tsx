import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../__mocks__/navigation';
import { AssetsView } from '../../../enums/assetsView';
import { NavigationStoreContext } from '../../../hooks/general/useNavigationState';
import { ShowInThreeDButton } from '../ShowInThreeDButton';

const asset = { space: 'asset-instance-space', externalId: 'FLOC-100' };

describe(ShowInThreeDButton.name, () => {
  it('is named Show in 3D', () => {
    renderButton();

    expect(screen.getByRole('button', { name: 'Show in 3D' })).toBeVisible();
  });

  it('opens the 3D view with the asset pending', async () => {
    const { store } = renderButton();

    await userEvent.click(screen.getByRole('button', { name: 'Show in 3D' }));

    expect(store.getState().navigationState).toMatchObject({ threeDAsset: asset });
    expect(store.getState().navigationState).not.toHaveProperty('assetsView');
  });

  it('does not also open the row it sits in', async () => {
    const onRowClick = vi.fn();
    const { store } = renderButton(onRowClick);

    await userEvent.click(screen.getByRole('button', { name: 'Show in 3D' }));

    expect(onRowClick).not.toHaveBeenCalled();
    expect(store.getState().navigationState.selectedAsset).toBeNull();
  });

  it('leaves the asset page and the list for the 3D view', async () => {
    const store = makeNavigationStore({ selectedAsset: asset, assetsView: AssetsView.LIST });

    renderButton(vi.fn(), store);
    await userEvent.click(screen.getByRole('button', { name: 'Show in 3D' }));

    expect(store.getState().navigationState.selectedAsset).toBeNull();
    expect(store.getState().navigationState).not.toHaveProperty('assetsView');
  });
});

function renderButton(onRowClick = vi.fn(), store = makeNavigationStore()) {
  render(
    <NavigationStoreContext.Provider value={store}>
      <div role="presentation" onClick={onRowClick}>
        <ShowInThreeDButton asset={asset} />
      </div>
    </NavigationStoreContext.Provider>,
  );

  return { store };
}
