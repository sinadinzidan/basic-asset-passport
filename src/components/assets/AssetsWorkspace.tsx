import { AssetsView } from '../../enums/assetsView';
import { RevealWidgetThreeDView } from '../../features/reveal-widget/components/RevealWidgetThreeDView';
import { useAssetsView } from '../../hooks/assets/useAssetsView';

import { AssetTable } from './AssetTable';
import { ThreeDView } from './three-d';

export function AssetsWorkspace() {
  const assetsView = useAssetsView();

  if (assetsView === AssetsView.THREE_D_WIDGET) return <RevealWidgetThreeDView />;

  return assetsView === AssetsView.LIST ? <AssetTable /> : <ThreeDView />;
}
