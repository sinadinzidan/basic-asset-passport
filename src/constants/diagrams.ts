export const REJECTED_ANNOTATION_STATUS = 'Rejected';
export const DIAGRAM_QUERY_LIMIT = 1000;
export const DIAGRAM_MAX_QUERY_PAGES = 10;
export const DIAGRAM_FIRST_PAGE = 1;
export const DIAGRAM_NAME_LOCALE = 'en-u-kn';
export const DIAGRAM_QUERY_STALE_TIME_MS = 300_000;

export const SHOW_IN_DIAGRAM_LABEL = 'Show in P&ID';
export const DIAGRAM_LOOKING_UP_HINT = 'Looking for P&IDs that show this asset...';
export const DIAGRAM_NONE_HINT = 'This asset is not on any P&ID.';
export const DIAGRAM_LOOKUP_FAILED_HINT = 'P&IDs could not be looked up.';
export const DIAGRAM_PICKER_LABEL = 'P&ID';
export const DIAGRAM_LOADING_MESSAGE = 'Loading P&ID...';
export const DIAGRAM_LOAD_ERROR_TITLE = 'The P&ID could not be loaded';
export const CLOSE_DIAGRAM_LABEL = 'Close P&ID';
export const DIAGRAM_SELECTED_ASSET_LABEL = 'Selected asset';
export const DIAGRAM_LOAD_ERROR_DESCRIPTION = 'Try again, or pick another P&ID.';
export const DIAGRAM_ASSET_LEGEND = 'Highlighted: the selected asset';

export const PID_CANVAS_EMPTY_TITLE = 'The P&ID canvas is empty';
export const PID_CANVAS_EMPTY_DESCRIPTION =
  'Add the P&IDs of an asset with its add button in the asset list.';
export const PID_CANVAS_LABEL = 'P&ID canvas';
export const PID_CANVAS_PAGE_LABEL = 'Page';
export const PID_CANVAS_ZOOM_IN_LABEL = 'Zoom in on P&IDs';
export const PID_CANVAS_ZOOM_OUT_LABEL = 'Zoom out of P&IDs';
export const PID_CANVAS_FIT_LABEL = 'Fit all P&IDs';
export const PID_CANVAS_ZOOM_LEVEL_LABEL = 'Zoom level';
export const PID_CANVAS_BOARD_LABEL =
  'P&ID board. Drag to pan, scroll to zoom; plus, minus and 0 keys zoom and fit, arrow keys pan.';
export const PID_CANVAS_TILE_WIDTH_PX = 520;
export const PID_CANVAS_TILE_GAP_PX = 24;
export const PID_CANVAS_GRID_PX = 24;
export const PID_CANVAS_MIN_ZOOM = 0.1;
export const PID_CANVAS_MAX_ZOOM = 4;
export const PID_CANVAS_ZOOM_STEP = 1.25;
export const PID_CANVAS_WHEEL_ZOOM_SENSITIVITY = 0.0015;
export const PID_CANVAS_DRAG_THRESHOLD_PX = 4;
export const PID_CANVAS_FIT_PADDING_PX = 32;
export const PID_CANVAS_KEY_PAN_PX = 80;
export const PID_TILE_PRELOAD_MARGIN = '600px';
export const TWIN_CANVAS_SWITCH_LABEL = 'Viewer canvas';

export const formatAddDiagramsLabel = (name: string): string =>
  `Add P&IDs of ${name} to the canvas`;
export const formatDiagramsAddedMessage = (count: number, name: string): string =>
  `Added ${count} ${count === 1 ? 'P&ID' : 'P&IDs'} of ${name} to the canvas.`;
export const formatNoDiagramsMessage = (name: string): string => `${name} is not on any P&ID.`;
export const formatDiagramsLookupFailedMessage = (name: string, reason: string | null): string =>
  [`The P&IDs of ${name} could not be looked up.`, reason].filter(Boolean).join(' ');
export const formatRemoveDiagramLabel = (name: string): string => `Remove ${name} from the canvas`;
export const PID_CANVAS_CLEAR_LABEL = 'Clear the P&ID canvas';
