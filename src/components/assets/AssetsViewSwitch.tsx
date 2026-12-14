import {
  SegmentedControl,
  SegmentedControlButton,
  SegmentedControlList,
} from '@cognite/aura/components/segmented-control';

import { ASSETS_VIEW_SWITCH_LABEL } from '../../constants/assets';
import {
  ASSETS_VIEW_LABELS,
  AssetsView,
  DEFAULT_ASSETS_VIEW,
  isAssetsView,
} from '../../enums/assetsView';
import { useNavigationState } from '../../hooks/general/useNavigationState';

export function AssetsViewSwitch() {
  const assetsView = useNavigationState(
    (store) => store.navigationState.assetsView ?? DEFAULT_ASSETS_VIEW,
  );
  const changeAssetsView = useNavigationState((store) => store.actions.changeAssetsView);

  function handleValueChange(value: unknown): void {
    if (isAssetsView(value)) changeAssetsView(value);
  }

  return (
    <SegmentedControl value={assetsView} onValueChange={handleValueChange}>
      <SegmentedControlList aria-label={ASSETS_VIEW_SWITCH_LABEL}>
        {Object.values(AssetsView).map((view) => (
          <SegmentedControlButton key={view} value={view} tabContent="label-only">
            {ASSETS_VIEW_LABELS[view]}
          </SegmentedControlButton>
        ))}
      </SegmentedControlList>
    </SegmentedControl>
  );
}
