import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useCanvasZoom } from '../useCanvasZoom';

const LIMITS = { initial: 1, min: 0.5, max: 1.5, step: 0.5 };

describe(useCanvasZoom.name, () => {
  it('starts at the initial zoom', () => {
    const { result } = renderHook(() => useCanvasZoom(LIMITS));

    expect(result.current.zoom).toBe(1);
    expect(result.current.canZoomIn).toBe(true);
    expect(result.current.canZoomOut).toBe(true);
  });

  it('zooms in up to the maximum', () => {
    const { result } = renderHook(() => useCanvasZoom(LIMITS));

    act(() => result.current.zoomIn());
    act(() => result.current.zoomIn());

    expect(result.current.zoom).toBe(1.5);
    expect(result.current.canZoomIn).toBe(false);
  });

  it('zooms out down to the minimum', () => {
    const { result } = renderHook(() => useCanvasZoom(LIMITS));

    act(() => result.current.zoomOut());
    act(() => result.current.zoomOut());

    expect(result.current.zoom).toBe(0.5);
    expect(result.current.canZoomOut).toBe(false);
  });

  it('resets to the initial zoom', () => {
    const { result } = renderHook(() => useCanvasZoom(LIMITS));

    act(() => result.current.zoomIn());
    act(() => result.current.resetZoom());

    expect(result.current.zoom).toBe(1);
  });
});
