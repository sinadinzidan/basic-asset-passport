import {
  SegmentedControl,
  SegmentedControlButton,
  SegmentedControlList,
} from '@cognite/aura/components/segmented-control';

import { TWIN_CANVAS_SWITCH_LABEL } from '../../../constants/diagrams';
import {
  DEFAULT_TWIN_CANVAS,
  isTwinCanvas,
  TWIN_CANVAS_LABELS,
  TwinCanvas,
} from '../../../enums/twinCanvas';
import { useNavigationState } from '../../../hooks/general/useNavigationState';

export function TwinCanvasSwitch() {
  const twinCanvas = useNavigationState(
    (store) => store.navigationState.twinCanvas ?? DEFAULT_TWIN_CANVAS,
  );
  const changeTwinCanvas = useNavigationState((store) => store.actions.changeTwinCanvas);

  function handleValueChange(value: unknown): void {
    if (isTwinCanvas(value)) changeTwinCanvas(value);
  }

  return (
    <SegmentedControl value={twinCanvas} onValueChange={handleValueChange}>
      <SegmentedControlList aria-label={TWIN_CANVAS_SWITCH_LABEL}>
        {Object.values(TwinCanvas).map((canvas) => (
          <SegmentedControlButton key={canvas} value={canvas} tabContent="label-only">
            {TWIN_CANVAS_LABELS[canvas]}
          </SegmentedControlButton>
        ))}
      </SegmentedControlList>
    </SegmentedControl>
  );
}
