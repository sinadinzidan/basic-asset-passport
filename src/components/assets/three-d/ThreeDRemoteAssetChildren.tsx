import type { ReactNode } from 'react';

import { useThreeDAssetChildrenViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetChildrenViewModel';
import type { AssetListItem } from '../../../types/asset';

import { ThreeDAssetChildRows } from './ThreeDAssetChildRows';

type ThreeDRemoteAssetChildrenProps = {
  parent: AssetListItem;
  renderChild: (child: AssetListItem) => ReactNode;
};

export function ThreeDRemoteAssetChildren({ parent, renderChild }: ThreeDRemoteAssetChildrenProps) {
  const rows = useThreeDAssetChildrenViewModel(parent);

  return <ThreeDAssetChildRows rows={rows} renderChild={renderChild} />;
}
