import { Box3, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { readAlignedBoxes } from '../readAlignedBoxes';

describe(readAlignedBoxes.name, () => {
  it('returns the boxes as read when every node has one', async () => {
    const read = vi.fn((ids: number[]) => Promise.resolve(ids.map(makeBox)));

    const boxes = await readAlignedBoxes([1, 2, 3], read);

    expect(boxes.map(readMinX)).toEqual([1, 2, 3]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps each box with its node when some nodes have no box', async () => {
    const withoutBox = new Set([2, 5]);
    const read = vi.fn((ids: number[]) =>
      Promise.resolve(ids.filter((id) => !withoutBox.has(id)).map(makeBox)),
    );

    const boxes = await readAlignedBoxes([1, 2, 3, 4, 5, 6], read);

    expect(boxes.map((box) => (box.isEmpty() ? null : readMinX(box)))).toEqual([
      1,
      null,
      3,
      4,
      null,
      6,
    ]);
  });

  it('gives an empty box for a single node that cannot be read', async () => {
    const read = vi.fn((ids: number[]) =>
      ids.length === 1 && ids[0] === 2
        ? Promise.reject(new Error('Not found'))
        : Promise.resolve(ids.filter((id) => id !== 2).map(makeBox)),
    );

    const boxes = await readAlignedBoxes([1, 2], read);

    expect(boxes[0]?.isEmpty()).toBe(false);
    expect(boxes[1]?.isEmpty()).toBe(true);
  });

  it('asks nothing for no nodes', async () => {
    const read = vi.fn(() => Promise.resolve([]));

    expect(await readAlignedBoxes([], read)).toEqual([]);
    expect(read).not.toHaveBeenCalled();
  });
});

function makeBox(id: number): Box3 {
  return new Box3(new Vector3(id, 0, 0), new Vector3(id + 1, 1, 1));
}

function readMinX(box: Box3): number {
  return box.min.x;
}
