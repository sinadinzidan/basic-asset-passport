import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import {
  useWidgetThreeDViewModel,
  UseWidgetThreeDViewModelContext,
} from '../useWidgetThreeDViewModel';

describe(useWidgetThreeDViewModel.name, () => {
  it('uses the widget engine outside mock mode', () => {
    expect(renderViewModel(false).result.current.canUseWidgetEngine).toBe(true);
  });

  it('keeps the mock 3D client in mock mode', () => {
    expect(renderViewModel(true).result.current.canUseWidgetEngine).toBe(false);
  });
});

function renderViewModel(isMockMode: boolean) {
  return renderHook(() => useWidgetThreeDViewModel(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <UseWidgetThreeDViewModelContext.Provider value={{ isMockMode }}>
        {children}
      </UseWidgetThreeDViewModelContext.Provider>
    ),
  });
}
