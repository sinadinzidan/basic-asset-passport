import { describe, expect, it } from 'vitest';

import { boardWidth, fitView, panBy, wheelZoomFactor, zoomAt } from '../canvasView';

const LIMITS = { min: 0.1, max: 4 };

describe(zoomAt.name, () => {
  it('keeps the point under the cursor in place', () => {
    const view = { x: 100, y: 50, scale: 1 };

    const next = zoomAt(view, 2, { x: 300, y: 250 }, LIMITS);

    expect(next).toEqual({ x: -100, y: -150, scale: 2 });
    expect((300 - next.x) / next.scale).toBe((300 - view.x) / view.scale);
  });

  it('stays within the zoom limits', () => {
    const view = { x: 0, y: 0, scale: 1 };

    expect(zoomAt(view, 10, { x: 0, y: 0 }, LIMITS).scale).toBe(4);
    expect(zoomAt(view, 0.01, { x: 0, y: 0 }, LIMITS).scale).toBe(0.1);
  });
});

describe(panBy.name, () => {
  it('moves the board by the drag distance', () => {
    expect(panBy({ x: 10, y: 20, scale: 2 }, { x: 5, y: -8 })).toEqual({ x: 15, y: 12, scale: 2 });
  });
});

describe(fitView.name, () => {
  it('fits the content in the viewport with padding and centres it', () => {
    const view = fitView({ width: 1000, height: 500 }, { width: 520, height: 520 }, 10, LIMITS);

    expect(view).toEqual({ scale: 0.5, x: 10, y: 135 });
  });

  it('never enlarges small content beyond 100%', () => {
    const view = fitView({ width: 100, height: 100 }, { width: 500, height: 300 }, 0, LIMITS);

    expect(view).toEqual({ scale: 1, x: 200, y: 100 });
  });

  it('keeps the default view when nothing has a size yet', () => {
    expect(fitView({ width: 0, height: 0 }, { width: 500, height: 300 }, 0, LIMITS)).toEqual({
      x: 0,
      y: 0,
      scale: 1,
    });
  });
});

describe(wheelZoomFactor.name, () => {
  it('zooms in when the wheel turns up and out when it turns down', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(0)).toBe(1);
  });
});

describe(boardWidth.name, () => {
  it('lays the tiles out in a roughly square grid', () => {
    expect(boardWidth(1, 100, 10)).toBe(100);
    expect(boardWidth(4, 100, 10)).toBe(210);
    expect(boardWidth(5, 100, 10)).toBe(320);
  });

  it('is one tile wide when there is no tile', () => {
    expect(boardWidth(0, 100, 10)).toBe(100);
  });
});
