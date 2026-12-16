import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { UseIsOnScreenContext, useIsOnScreen, type ObserveVisibility } from '../useIsOnScreen';

const MARGIN = '100px';

describe(useIsOnScreen.name, () => {
  it('is off screen until the element is seen', () => {
    const { result } = renderOnScreen(vi.fn(() => () => undefined));

    expect(result.current).toBe(false);
  });

  it('stays on screen once the element was seen and stops watching', () => {
    const stopWatching = vi.fn();
    let reportVisible = (): void => undefined;
    const observe: ObserveVisibility = vi.fn((_element, _margin, onVisible) => {
      reportVisible = onVisible;

      return stopWatching;
    });
    const { result } = renderOnScreen(observe);

    act(() => reportVisible());

    expect(result.current).toBe(true);
    expect(observe).toHaveBeenCalledWith(expect.any(Element), MARGIN, expect.any(Function));
    expect(stopWatching).toHaveBeenCalled();
  });

  it('does not watch without an element', () => {
    const observe = vi.fn(() => () => undefined);
    const { result } = renderHook(() => useIsOnScreen({ current: null }, MARGIN), {
      wrapper: makeWrapper(observe),
    });

    expect(result.current).toBe(false);
    expect(observe).not.toHaveBeenCalled();
  });
});

function renderOnScreen(observe: ObserveVisibility) {
  const element = document.createElement('div');

  return renderHook(() => useIsOnScreen({ current: element }, MARGIN), {
    wrapper: makeWrapper(observe),
  });
}

function makeWrapper(observe: ObserveVisibility) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <UseIsOnScreenContext.Provider value={{ observeVisibility: observe }}>
        {children}
      </UseIsOnScreenContext.Provider>
    );
  };
}
