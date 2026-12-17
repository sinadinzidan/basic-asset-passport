import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { makeNavigationStore } from '../../../__mocks__/navigation';
import { AssetsView } from '../../../enums/assetsView';
import { NavigationStoreContext } from '../../general/useNavigationState';
import { useAssetsView } from '../useAssetsView';

describe(useAssetsView.name, () => {
  it('shows the list when no view was chosen', () => {
    const { result } = renderWithStore(makeNavigationStore());

    expect(result.current).toBe(AssetsView.LIST);
  });

  it('gives the view of a shared link', () => {
    const { result } = renderWithStore(makeNavigationStore({ assetsView: AssetsView.THREE_D }));

    expect(result.current).toBe(AssetsView.THREE_D);
  });

  it('follows the store when another view is chosen', () => {
    const store = makeNavigationStore();
    const { result } = renderWithStore(store);

    act(() => store.getState().actions.changeAssetsView(AssetsView.THREE_D));

    expect(result.current).toBe(AssetsView.THREE_D);
  });
});

function renderWithStore(store: ReturnType<typeof makeNavigationStore>) {
  return renderHook(() => useAssetsView(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <NavigationStoreContext.Provider value={store}>{children}</NavigationStoreContext.Provider>
    ),
  });
}
