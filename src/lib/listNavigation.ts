import { ARROW_DOWN_KEY, ARROW_UP_KEY, END_KEY, HOME_KEY } from '../constants/keyboard';

type ListMove = { key: string; index: number; count: number };

const MOVES: ReadonlyMap<string, (index: number, lastIndex: number) => number> = new Map([
  [ARROW_DOWN_KEY, (index: number, lastIndex: number) => Math.min(index + 1, lastIndex)],
  [ARROW_UP_KEY, (index: number) => Math.max(index - 1, 0)],
  [HOME_KEY, () => 0],
  [END_KEY, (_index: number, lastIndex: number) => lastIndex],
]);

export function getNextListIndex({ key, index, count }: ListMove): number | undefined {
  const move = MOVES.get(key);

  if (!move || count === 0) return undefined;

  return move(index, count - 1);
}
