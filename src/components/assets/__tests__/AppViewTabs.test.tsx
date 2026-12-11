import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeNavigationStore } from '../../../__mocks__/navigation';
import { AppView } from '../../../enums/appView';
import { NavigationStoreContext } from '../../../hooks/general/useNavigationState';
import { AppViewTabs } from '../AppViewTabs';

describe(AppViewTabs.name, () => {
  it('offers the assets and the 3D view, with the assets open by default', () => {
    renderTabs();

    expect(screen.getByRole('tab', { name: 'Assets' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'false');
  });

  it('shows the 3D view as open when the navigation state says so', () => {
    renderTabs(AppView.THREE_D);

    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches to the 3D view and back', async () => {
    const store = renderTabs();

    await userEvent.click(screen.getByRole('tab', { name: '3D' }));

    expect(store.getState().navigationState.activeView).toBe(AppView.THREE_D);

    await userEvent.click(screen.getByRole('tab', { name: 'Assets' }));

    expect(store.getState().navigationState.activeView).toBeUndefined();
  });

  it('keeps the selected asset when switching to the 3D view', async () => {
    const selectedAsset = { space: 'asset-instance-space', externalId: 'FLOC-100' };
    const store = renderTabs(undefined, selectedAsset);

    await userEvent.click(screen.getByRole('tab', { name: '3D' }));

    expect(store.getState().navigationState.selectedAsset).toEqual(selectedAsset);
  });
});

function renderTabs(activeView?: AppView, selectedAsset?: { space: string; externalId: string }) {
  const store = makeNavigationStore({ activeView, selectedAsset });

  render(
    <NavigationStoreContext.Provider value={store}>
      <AppViewTabs />
    </NavigationStoreContext.Provider>,
  );

  return store;
}
