import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeFakeWidget } from '../../__mocks__/FakeRevealWidget';
import { useWidgetBinding, WidgetBindingContext } from '../useWidgetBinding';

describe(useWidgetBinding.name, () => {
  it('reads the widget binding from its provider', () => {
    const { binding } = makeFakeWidget();

    const { result } = renderHook(() => useWidgetBinding(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <WidgetBindingContext.Provider value={binding}>{children}</WidgetBindingContext.Provider>
      ),
    });

    expect(result.current).toBe(binding);
  });

  it('fails outside its provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => useWidgetBinding())).toThrow(
      'useWidgetBinding must be used inside a WidgetBindingContext provider.',
    );
  });
});
