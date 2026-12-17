import type { AssetsView } from '../../enums/assetsView';
import { DEFAULT_ASSETS_VIEW } from '../../enums/assetsView';
import { useNavigationState } from '../general/useNavigationState';

export function useAssetsView(): AssetsView {
  return useNavigationState((store) => store.navigationState.assetsView ?? DEFAULT_ASSETS_VIEW);
}
