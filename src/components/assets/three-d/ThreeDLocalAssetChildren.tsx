import type { ReactNode } from 'react';

import { useThreeDLocalChildrenViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDLocalChildrenViewModel';
import type { AssetListItem } from '../../../types/asset';

import { ThreeDAssetChildRows } from './ThreeDAssetChildRows';

type ThreeDLocalAssetChildrenProps = {
  items: AssetListItem[];
  renderChild: (child: AssetListItem) => ReactNode;
};

export function ThreeDLocalAssetChildren({ items, renderChild }: ThreeDLocalAssetChildrenProps) {
  const rows = useThreeDLocalChildrenViewModel(items);

  return <ThreeDAssetChildRows rows={rows} renderChild={renderChild} />;
}
