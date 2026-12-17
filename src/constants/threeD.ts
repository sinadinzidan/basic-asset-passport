import type { TimeseriesTrendsQueryOptions } from '../types/timeseries';
import type { ViewerInsets } from '../types/twinViewer';

import { MS_PER_HOUR } from './time';

export const TWIN = {
  REVEAL_CAD_MODEL_TYPE: 'cad',
  FOCUS_DURATION_MILLISECONDS: 900,
  FOCUS_RADIUS_FACTOR: 2.2,
  CAD_NODE_LIMIT: 100_000,
  MAPPING_PAGE_LIMIT: 1000,
  MAPPING_LIMIT: 100_000,
  DMS_ONLY_ERROR: /dms only/i,
  INSTANCE_RETRIEVE_LIMIT: 1000,
  QUERY_PAGE_LIMIT: 5000,
  HOVER_TINT: 0x9be7ff,
  MIN_FRAMED_SCREEN_SHARE: 0.05,
} as const;

export const SCENE = {
  PAGE_LIMIT: 100,
  MAX_PAGES: 20,
  MODEL_PAGE_LIMIT: 10000,
  UNIT_SCALE: 1,
  CAMERA_LOOK_DISTANCE: 50,
} as const;

export const CALLOUT_LAYOUT = {
  EDGE_MARGIN: 8,
  TOP_INSET: 12,
  BOTTOM_INSET: 64,
  STEM_LENGTH: 28,
} as const;

export const CRITICALITY_PIN = {
  MAX_VISIBLE: 40,
  BOX_BATCH_SIZE: 1000,
  SPACING_PX: 4,
} as const;

export const CRITICALITY_PIN_ATTRIBUTE = 'data-criticality-pin';
export const CRITICALITY_PIN_STALE_TIME_MS = 300_000;
export const CRITICALITY_PINS_LABEL = 'Criticality: pin the high-criticality assets';
export const CRITICALITY_PINS_FAILED_TITLE = 'Criticality pins unavailable';
export const CRITICALITY_PINS_FAILED_DESCRIPTION =
  'The criticality of the assets in this scene could not be read.';

export const NO_VIEWER_INSETS: ViewerInsets = { left: 0, right: 0 };

export const THREE_D_QUERY_STALE_TIME_MS = Infinity;
export const SCENE_LIST_STALE_TIME_MS = 60_000;
export const LOADING_INDICATOR_OPACITY = 0.6;
export const THREE_D_BACKGROUND_TOKEN = '--three-d-background';
export const THREE_D_PAGE_DESCRIPTION =
  'Explore a CDF scene and its contextualized assets. Pick an asset in the model or in the list to see its details.';

export const SCENE_PICKER_LABEL = 'Scene';
export const LOADING_SCENES_MESSAGE = 'Loading scenes…';
export const SCENES_UNAVAILABLE_MESSAGE = 'Scenes unavailable';
export const NO_SCENE_MODEL_LOADED_MESSAGE = 'No model of the scene could be loaded.';
export const NO_SCENES_PLACEHOLDER = 'No scenes';
export const SCENES_ERROR_TITLE = 'The scenes could not be listed.';
export const NO_SCENES_TITLE = 'No scenes found';
export const NO_SCENES_DESCRIPTION =
  'Create a scene in CDF and add at least one CAD model to it, then come back here.';
export const NO_SCENE_MODELS_TITLE = 'This scene has no model to show';
export const NO_SCENE_MODELS_DESCRIPTION =
  'Add a CAD model to the scene in CDF or pick another scene.';
export const CAD_ONLY_TITLE = 'Only CAD models are supported here';
export const CAD_ONLY_DESCRIPTION =
  'This scene holds point clouds or 360° images only; the 3D view needs a CAD model.';
export const SCENE_LOAD_FAILED_TITLE = 'The scene did not load';
export const SCENE_LOADING_MESSAGE = "Streaming the scene's models from CDF…";
export const RENDERER_FAILED_TITLE = '3D view unavailable';
export const RENDERER_FAILED_DESCRIPTION =
  'The viewer could not start. It needs WebGL, which this browser or device may not provide.';
export const CONNECTION_HINT =
  'Check your connection and your access to this CDF project, then try again.';

export const REGISTER_SEARCH_PLACEHOLDER = 'Search assets';
export const REGISTER_SEARCH_LABEL = 'Search assets in the register';
export const ASSETS_PANEL_TITLE = 'Assets';
export const ASSETS_PANEL_DESCRIPTION = 'Select an asset from the register to find it in 3D.';
export const ASSET_LIST_LOADING_MESSAGE = 'Loading assets…';
export const ASSET_LIST_FAILED_TITLE = 'The assets could not be loaded.';
export const ASSET_LIST_EMPTY_MESSAGE = 'There are no assets in the register.';
export const ASSET_LIST_PAGE_SIZE = 50;
export const SEE_MORE_ASSETS_LABEL = 'See more';
export const THREE_D_ONLY_LABEL = 'Only assets in 3D';
export const THREE_D_ONLY_EMPTY_MESSAGE =
  'No register asset is linked to the 3D model of this scene.';
export const PLANT_LABEL = 'Plant';
export const CHILD_ASSETS_LOADING_MESSAGE = 'Loading child assets…';
export const CHILD_ASSETS_FAILED_TITLE = 'The child assets could not be loaded.';
export const NO_CHILD_ASSETS_MESSAGE = 'No child assets';
export const ASSETS_FAILED_TITLE = 'The assets linked to this scene could not be loaded.';
export const FIND_ASSET_LABEL = 'Finding the asset in 3D';
export const OPEN_ASSET_LABEL = 'Open asset';
export const CLOSE_FIND_ASSET_LABEL = 'Close';

export const TOOLBAR_LABEL = '3D view tools';
export const ZOOM_TO_PICK_LABEL = 'Zoom to the picked asset';
export const FIT_SCENE_LABEL = 'Fit the whole scene';
export const XRAY_LABEL = 'X-ray: show the other parts as ghosts';
export const CLOSE_CALLOUT_LABEL = 'Close';

export const CALLOUT_FALLBACK_DESCRIPTION = 'CDF asset';
export const CALLOUT_DETAILS_LABEL = 'Asset details';
export const CALLOUT_DETAILS_LOADING_MESSAGE = 'Loading asset details…';

export const SHOW_IN_THREE_D_LABEL = 'Show in 3D';

export const TAGS_FACT_KEY = 'Tags';
export const ALIASES_FACT_KEY = 'Aliases';
export const FACT_LIST_SEPARATOR = ', ';
export const DOCUMENT_CLASS_ATTRIBUTE = 'class';
export const SHOW_IN_THREE_D_COLUMN_HEADER = '3D';

export const CALLOUT_SERIES_LIMIT = 4;
export const CALLOUT_SERIES_REFRESH_MS = 30_000;
const CALLOUT_TREND_WINDOW_HOURS = 24;

export const CALLOUT_TREND_WINDOW_MS = CALLOUT_TREND_WINDOW_HOURS * MS_PER_HOUR;
export const CALLOUT_TREND_GRANULARITY = '30m';
export const CALLOUT_TREND_QUERY_OPTIONS: TimeseriesTrendsQueryOptions = {
  windowMs: CALLOUT_TREND_WINDOW_MS,
  granularity: CALLOUT_TREND_GRANULARITY,
  refetchIntervalMs: CALLOUT_SERIES_REFRESH_MS,
};
export const CALLOUT_SPARKLINE_SIZE = { width: 96, height: 32, padding: 2 };
export const CALLOUT_MINIMUM_TREND_POINTS = 2;
export const CALLOUT_SERIES_LABEL = 'Time series';
export const CALLOUT_SERIES_HINT = '30-minute averages over the last 24 hours';
export const CALLOUT_SERIES_LOADING_MESSAGE = 'Loading time series…';
export const CALLOUT_SERIES_ERROR_MESSAGE = 'The time series could not be loaded.';
export const CALLOUT_SERIES_EMPTY_MESSAGE = 'No time series linked';
export const CALLOUT_SERIES_NO_DATA = 'No data in the last 24 hours';
export const CALLOUT_SERIES_NOT_NUMERIC = 'Not a numeric series';
export const CALLOUT_SERIES_TREND_FAILED = 'Trend unavailable';
export const CALLOUT_SERIES_MORE_MESSAGE = 'More time series are on the asset page.';
export const CALLOUT_NO_VALUE = '—';
export const CALLOUT_LOOKUP_LOADING_MESSAGE = 'Looking up the asset in the register…';
export const CALLOUT_LOOKUP_ERROR_MESSAGE = 'The asset could not be looked up in the register.';
export const CALLOUT_NOT_IN_REGISTER_MESSAGE = 'This asset is not in the asset register.';
export const SEE_MORE_DETAILS_LABEL = 'See more details';
export const READING_JUST_NOW = 'just now';
export const READING_AGE_MINUTES_UNIT = 'min';
export const READING_AGE_HOURS_UNIT = 'h';
export const READING_AGE_DAYS_UNIT = 'd';
