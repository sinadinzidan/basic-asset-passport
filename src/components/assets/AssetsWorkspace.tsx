import { AssetsView } from '../../enums/assetsView';
import { useAssetsView } from '../../hooks/assets/useAssetsView';

import { AssetTable } from './AssetTable';
import { ThreeDView } from './three-d';

export function AssetsWorkspace() {
  const assetsView = useAssetsView();

  return assetsView === AssetsView.LIST ? <AssetTable /> : <ThreeDView />;
}
