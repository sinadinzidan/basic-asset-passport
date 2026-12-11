import { AppViewTabs, AssetTable, SelectedAssetBreadcrumb } from '../../components/assets';
import { ThreeDView } from '../../components/assets/three-d';
import { AppTopbar } from '../../components/general';
import { AppView } from '../../enums/appView';
import { useNavigationState } from '../../hooks/general/useNavigationState';

import { AssetDetails } from './AssetDetails';

export function Assets() {
  const selectedAsset = useNavigationState((store) => store.navigationState.selectedAsset);
  const activeView = useNavigationState((store) => store.navigationState.activeView);

  return (
    <>
      <AppTopbar breadcrumb={selectedAsset ? <SelectedAssetBreadcrumb /> : null} />
      <AppViewTabs />
      {activeView === AppView.THREE_D ? <ThreeDView /> : null}
      {activeView !== AppView.THREE_D && selectedAsset ? <AssetDetails /> : null}
      {activeView !== AppView.THREE_D && !selectedAsset ? <AssetTable /> : null}
    </>
  );
}
