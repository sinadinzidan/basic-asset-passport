import type { CaseDraft } from './caseDraft';

export type CalloutCaseDraft = CaseDraft & {
  seriesKeys: string[];
  rangeStart: number;
  rangeEnd: number;
};
