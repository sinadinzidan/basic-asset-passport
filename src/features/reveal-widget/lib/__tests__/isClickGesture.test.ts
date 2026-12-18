import { describe, expect, it } from 'vitest';

import { isClickGesture } from '../isClickGesture';

describe(isClickGesture.name, () => {
  it('treats a press and release at the same point as a click', () => {
    expect(isClickGesture({ x: 10, y: 10 }, { x: 10, y: 10 }, 4)).toBe(true);
  });

  it('treats a small wobble within the tolerance as a click', () => {
    expect(isClickGesture({ x: 10, y: 10 }, { x: 13, y: 12 }, 4)).toBe(true);
  });

  it('treats a drag beyond the tolerance as camera navigation', () => {
    expect(isClickGesture({ x: 10, y: 10 }, { x: 30, y: 10 }, 4)).toBe(false);
  });
});
