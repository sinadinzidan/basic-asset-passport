import type { NodeOrEdge } from '@cognite/sdk';

export type QueryPage = {
  items: Partial<Record<string, NodeOrEdge[]>>;
  nextCursor?: Partial<Record<string, string>>;
};
