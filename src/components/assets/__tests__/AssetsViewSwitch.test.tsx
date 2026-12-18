import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeNavigationStore } from '../../../__mocks__/navigation';
import { AssetsView } from '../../../enums/assetsView';
import { NavigationStoreContext } from '../../../hooks/general/useNavigationState';
import { AssetsViewSwitch } from '../AssetsViewSwitch';

describe(AssetsViewSwitch.name, () => {
  it('offers 3D and List, with List chosen by default', () => {
    renderSwitch();

    const tabs = screen.getAllByRole('tab');

    expect(tabs.map((tab) => tab.textContent)).toEqual(['List', '3D', '3D (Reveal widget)']);
    expect(screen.getByRole('tab', { name: 'List' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'false');
  });

  it('is named for assistive technology', () => {
    renderSwitch();

    expect(screen.getByRole('tablist', { name: 'Asset view' })).toBeInTheDocument();
  });

  it('shows the 3D view when the state says so', () => {
    renderSwitch(AssetsView.THREE_D);

    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
  });

  it('switches to 3D and back, keeping the state in the navigation store', async () => {
    const store = renderSwitch();

    await userEvent.click(screen.getByRole('tab', { name: '3D' }));

    expect(store.getState().navigationState.assetsView).toBe(AssetsView.THREE_D);

    await userEvent.click(screen.getByRole('tab', { name: 'List' }));

    expect(store.getState().navigationState).not.toHaveProperty('assetsView');
  });
});

function renderSwitch(assetsView?: AssetsView) {
  const store = makeNavigationStore(assetsView ? { assetsView } : {});

  render(
    <NavigationStoreContext.Provider value={store}>
      <AssetsViewSwitch />
    </NavigationStoreContext.Provider>,
  );

  return store;
}
