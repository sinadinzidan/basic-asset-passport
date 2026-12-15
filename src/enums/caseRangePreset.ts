export enum CaseRangePreset {
  LAST_DAY = 'LAST_DAY',
  LAST_WEEK = 'LAST_WEEK',
  LAST_MONTH = 'LAST_MONTH',
}

export const CASE_RANGE_PRESET_LABELS: Record<CaseRangePreset, string> = {
  [CaseRangePreset.LAST_DAY]: 'Last 24 hours',
  [CaseRangePreset.LAST_WEEK]: 'Last 7 days',
  [CaseRangePreset.LAST_MONTH]: 'Last 30 days',
};
