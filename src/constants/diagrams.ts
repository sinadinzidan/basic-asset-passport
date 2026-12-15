export const CDM_SPACE = 'cdf_cdm';
export const CDM_VERSION = 'v1';
export const DIAGRAM_ANNOTATION_VIEW = 'CogniteDiagramAnnotation';
export const DIAGRAM_FILE_VIEW = 'CogniteFile';
export const DIAGRAM_FILE_NAME_PROPERTY = 'name';
export const REJECTED_ANNOTATION_STATUS = 'Rejected';
export const EDGE_START_NODE_PROPERTY = ['edge', 'startNode'] as const;
export const EDGE_END_NODE_PROPERTY = ['edge', 'endNode'] as const;
export const DIAGRAM_ANNOTATION_PROPERTIES = [
  'status',
  'startNodeText',
  'startNodeXMin',
  'startNodeXMax',
  'startNodeYMin',
  'startNodeYMax',
  'startNodePageNumber',
] as const;
export const DIAGRAM_QUERY_LIMIT = 1000;
export const DIAGRAM_MAX_QUERY_PAGES = 10;
export const DIAGRAM_FIRST_PAGE = 1;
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
export const DIAGRAM_ASSET_LEGEND = 'Highlighted: the asset picked in 3D';
