import type { RevealWidgetTrackingProps } from '@cognite/reveal-widget';

export const REVEAL_WIDGET_APP_IDENTIFIER = 'asset-passport';

export const REVEAL_WIDGET_TRACKING: RevealWidgetTrackingProps = { disabled: true };

export const isCoreDataModelProject = true;

export const SCENE_RESOURCE_TYPE = 'scene';

export const CAD_RESOURCE_TYPE = 'cad';

export const CLASSIC_SOURCE_TYPE = 'classic';

export const CLICK_MOVE_TOLERANCE_PIXELS = 4;

export const SCENE_MODEL_POLL_INTERVAL_MS = 250;

export const SCENE_MODEL_WAIT_TIMEOUT_MS = 60_000;

export const WIDGET_HOST_CLASS_NAME = 'size-full';

export const WIDGET_ENGINE_LOADING_MESSAGE = 'Loading the Reveal widget';

export const WIDGET_BINDING_MISSING_MESSAGE =
  'useWidgetBinding must be used inside a WidgetBindingContext provider.';
