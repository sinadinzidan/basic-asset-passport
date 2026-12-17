import { describe, expect, it } from 'vitest';

import { nextPageCursor, toCursors } from '../queryCursors';

describe(nextPageCursor.name, () => {
  it('keeps the cursor when the page is full', () => {
    expect(nextPageCursor([1, 2], 'cursor-2', 2)).toBe('cursor-2');
  });

  it('drops the cursor when the page is not full', () => {
    expect(nextPageCursor([1], 'cursor-2', 2)).toBeUndefined();
  });

  it('drops the cursor when the page has no items', () => {
    expect(nextPageCursor(undefined, 'cursor-2', 2)).toBeUndefined();
  });
});

describe(toCursors.name, () => {
  it('keeps only the result sets that have a cursor', () => {
    expect(toCursors({ scenes: 'cursor-1', sceneModels: undefined })).toEqual({
      scenes: 'cursor-1',
    });
  });

  it('is empty when no result set has a cursor', () => {
    expect(toCursors({ scenes: undefined })).toBeUndefined();
  });
});
