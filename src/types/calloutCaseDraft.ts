import type { CaseDraft } from './caseDraft';
import type { CaseRange } from './caseRange';

export type CalloutCaseDraft = CaseDraft &
  CaseRange & {
    seriesKeys: string[];
  };
