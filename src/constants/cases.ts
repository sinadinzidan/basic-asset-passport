export const CASE_EXTERNAL_ID_PREFIX = 'case-';

export const CASE_QUERY_LIMIT = 100;
export const CASE_QUERY_STALE_TIME_MS = 30_000;
export const CASE_TITLE_MAX_LENGTH = 100;
export const CASE_DESCRIPTION_MAX_LENGTH = 2000;
export const CASE_ASSIGNEE_MAX_LENGTH = 100;
export const CASE_TIMESERIES_MAX_COUNT = 100;

export const UNASSIGNED_LABEL = 'Unassigned';
export const UNKNOWN_CASE_AUTHOR_LABEL = 'Unknown author';
export const NO_CASE_RANGE_LABEL = 'No time range';

export const CASES_LOADING_MESSAGE = 'Loading cases...';
export const CASES_ERROR_TITLE = 'Cases could not be loaded';
export const CASES_ERROR_DESCRIPTION =
  'Check access to the Case view and the cases space, then try again.';
export const CASES_EMPTY_TITLE = 'No cases yet';
export const CASES_EMPTY_DESCRIPTION =
  'Create a case from a time series in the 3D view’s trend chart. It will appear here.';
export const SHOW_MORE_CASES_LABEL = 'Show more cases';

export const CREATE_CASE_LABEL = 'Create case';
export const CREATE_CASE_DIALOG_TITLE = 'Create case';
export const CREATE_CASE_HINT =
  'The case references the series shown in the chart and its visible time range. Change them in the chart first.';
export const CASE_SAVE_ERROR_TITLE = 'The case could not be saved';
export const CASE_INVALID_MESSAGE = `A case needs a title of up to ${CASE_TITLE_MAX_LENGTH} characters, an assignee, at least one time series and a time range that ends after it starts.`;
export const CASE_NO_SERIES_MESSAGE = 'Show at least one series in the chart to create a case.';
export const CASE_CREATED_MESSAGE = 'Case created.';
