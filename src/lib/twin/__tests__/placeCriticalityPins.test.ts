import { describe, expect, it } from 'vitest';

import type { PinCandidate } from '../../../types/twinViewer';
import {
  doPinRectanglesOverlap,
  isInsideViewport,
  placeCriticalityPins,
  toPinRectangle,
} from '../placeCriticalityPins';

const VIEWPORT = { width: 800, height: 600 };
const LABEL_SIZE = { width: 100, height: 40 };

describe(isInsideViewport.name, () => {
  it('accepts a point inside the viewport, edges included', () => {
    expect(isInsideViewport({ x: 0, y: 0 }, VIEWPORT)).toBe(true);
    expect(isInsideViewport({ x: 800, y: 600 }, VIEWPORT)).toBe(true);
  });

  it.each([
    { x: -1, y: 10 },
    { x: 10, y: -1 },
    { x: 801, y: 10 },
    { x: 10, y: 601 },
  ])('rejects a point outside the viewport (%o)', (point) => {
    expect(isInsideViewport(point, VIEWPORT)).toBe(false);
  });
});

describe(toPinRectangle.name, () => {
  it('centres the pin above its anchor, with the anchor at the bottom', () => {
    expect(toPinRectangle({ x: 200, y: 300 }, LABEL_SIZE)).toEqual({
      left: 150,
      top: 260,
      right: 250,
      bottom: 300,
    });
  });
});

describe(doPinRectanglesOverlap.name, () => {
  const first = { left: 0, top: 0, right: 100, bottom: 40 };

  it('finds rectangles that share an area', () => {
    expect(doPinRectanglesOverlap(first, { left: 50, top: 20, right: 150, bottom: 60 })).toBe(true);
  });

  it('keeps a small gap between pins, so touching rectangles overlap', () => {
    expect(doPinRectanglesOverlap(first, { left: 102, top: 0, right: 202, bottom: 40 })).toBe(true);
  });

  it('lets rectangles apart from each other stand', () => {
    expect(doPinRectanglesOverlap(first, { left: 120, top: 0, right: 220, bottom: 40 })).toBe(
      false,
    );
    expect(doPinRectanglesOverlap(first, { left: 0, top: 60, right: 100, bottom: 100 })).toBe(
      false,
    );
  });
});

describe(placeCriticalityPins.name, () => {
  it('places the pins nearest to the camera first', () => {
    // Arrange
    const candidates = [
      buildCandidate('far', { x: 100, y: 100 }, 90),
      buildCandidate('near', { x: 400, y: 100 }, 10),
      buildCandidate('middle', { x: 700, y: 100 }, 50),
    ];

    // Act
    const placed = placeCriticalityPins(candidates, VIEWPORT, 10);

    // Assert
    expect(placed.map((pin) => pin.key)).toEqual(['near', 'middle', 'far']);
    expect(placed[0].point).toEqual({ x: 400, y: 100 });
  });

  it('places at most the given number of pins', () => {
    const candidates = [
      buildCandidate('first', { x: 100, y: 100 }, 1),
      buildCandidate('second', { x: 400, y: 100 }, 2),
      buildCandidate('third', { x: 700, y: 100 }, 3),
    ];

    expect(placeCriticalityPins(candidates, VIEWPORT, 2).map((pin) => pin.key)).toEqual([
      'first',
      'second',
    ]);
  });

  it('skips a pin whose label would cover a nearer one', () => {
    const candidates = [
      buildCandidate('near', { x: 400, y: 300 }, 10),
      buildCandidate('covered', { x: 420, y: 310 }, 20),
      buildCandidate('apart', { x: 400, y: 500 }, 30),
    ];

    expect(placeCriticalityPins(candidates, VIEWPORT, 10).map((pin) => pin.key)).toEqual([
      'near',
      'apart',
    ]);
  });

  it('leaves out the pins whose anchor is outside the viewport', () => {
    const candidates = [
      buildCandidate('outside', { x: -20, y: 100 }, 1),
      buildCandidate('inside', { x: 400, y: 100 }, 2),
    ];

    expect(placeCriticalityPins(candidates, VIEWPORT, 10).map((pin) => pin.key)).toEqual([
      'inside',
    ]);
  });

  it('places nothing without candidates', () => {
    expect(placeCriticalityPins([], VIEWPORT, 10)).toEqual([]);
  });
});

function buildCandidate(
  key: string,
  point: { x: number; y: number },
  distance: number,
): PinCandidate {
  return { key, point, distance, size: LABEL_SIZE };
}
