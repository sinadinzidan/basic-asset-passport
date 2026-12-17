import type { CaseRangePreset } from '../enums/caseRangePreset';

import type { CaseRange } from './caseRange';

export type CaseRangeShortcut = CaseRange & {
  id: CaseRangePreset;
  label: string;
};
