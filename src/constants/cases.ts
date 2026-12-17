import { CaseRangePreset } from '../enums/caseRangePreset';

import { MS_PER_DAY } from './time';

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
export const CASE_SAVING_LABEL = 'Saving...';
export const CASE_TITLE_PLACEHOLDER = 'Say what needs looking into';
export const CASE_ASSIGNEE_PLACEHOLDER = 'Name of the person who takes the case';
export const CASE_DESCRIPTION_PLACEHOLDER = 'Describe what you see in the data';

const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;

export const CASE_RANGE_DURATION_MS: Record<CaseRangePreset, number> = {
  [CaseRangePreset.LAST_DAY]: MS_PER_DAY,
  [CaseRangePreset.LAST_WEEK]: DAYS_PER_WEEK * MS_PER_DAY,
  [CaseRangePreset.LAST_MONTH]: DAYS_PER_MONTH * MS_PER_DAY,
};

export const CASE_PICKER_FORMAT = 'DD MMM YYYY HH:mm';
export const CASE_UTC_INPUT_FORMAT = 'YYYY-MM-DDTHH:mm';
export const CASE_TIME_LOCALE = 'en-GB';
export const CASE_TIME_ZONE = 'UTC';
export const CASE_TIME_ZONE_SUFFIX = ' UTC';

export const CALLOUT_CASE_HINT =
  'Pick the time series and the time range the case is about, then who should look into it.';
export const CASE_SERIES_LABEL = 'Time series';
export const CASE_RANGE_PICKER_LABEL = 'Time range (UTC)';
export const CASE_SERIES_PLACEHOLDER = 'Pick the time series';
export const CASE_NO_NUMERIC_SERIES_MESSAGE =
  'This asset has no numeric time series to raise a case on.';
export const CASE_RANGE_INVALID_MESSAGE = 'The range must end after it starts.';
