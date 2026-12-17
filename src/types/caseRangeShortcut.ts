import type { CaseRangePreset } from '../enums/caseRangePreset';

export type CaseRangeShortcut = {
  id: CaseRangePreset;
  label: string;
  rangeStart: number;
  rangeEnd: number;
};
