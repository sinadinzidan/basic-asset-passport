import { Box3 } from 'three';

const HALF = 2;

type BoxReader = (nodeIds: number[]) => Promise<Box3[]>;

export async function readAlignedBoxes(nodeIds: number[], read: BoxReader): Promise<Box3[]> {
  if (nodeIds.length === 0) return [];

  if (nodeIds.length === 1) return [await readSingleBox(nodeIds, read)];

  const boxes = await read(nodeIds);

  if (boxes.length === nodeIds.length) return boxes;

  const middle = Math.ceil(nodeIds.length / HALF);

  const [first, second] = await Promise.all([
    readAlignedBoxes(nodeIds.slice(0, middle), read),
    readAlignedBoxes(nodeIds.slice(middle), read),
  ]);

  return [...first, ...second];
}

async function readSingleBox(nodeIds: number[], read: BoxReader): Promise<Box3> {
  try {
    const [box] = await read(nodeIds);

    return box ?? new Box3();
  } catch {
    return new Box3();
  }
}
