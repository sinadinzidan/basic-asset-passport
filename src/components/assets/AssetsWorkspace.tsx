import { AssetsView, DEFAULT_ASSETS_VIEW } from '../../enums/assetsView';
import { useNavigationState } from '../../hooks/general/useNavigationState';

import { AssetTable } from './AssetTable';
import { ThreeDView } from './three-d/ThreeDView';

export function AssetsWorkspace() {
  const assetsView = useNavigationState(
    (store) => store.navigationState.assetsView ?? DEFAULT_ASSETS_VIEW,
  );

  return assetsView === AssetsView.LIST ? <AssetTable /> : <ThreeDView />;
}
