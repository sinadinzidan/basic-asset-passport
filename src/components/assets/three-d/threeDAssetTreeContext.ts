import { createContext, useContext } from 'react';

import type { ThreeDAssetTree } from '../../../types/threeDAssetTree';

export const ThreeDAssetTreeContext = createContext<ThreeDAssetTree | null>(null);

export function useThreeDAssetTree(): ThreeDAssetTree {
  const tree = useContext(ThreeDAssetTreeContext);

  if (tree === null) {
    throw new Error('useThreeDAssetTree must be used inside a ThreeDAssetTreeContext provider.');
  }

  return tree;
}
