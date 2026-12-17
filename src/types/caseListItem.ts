import type { CaseSeries } from './caseSeries';

export type CaseListItem = {
  key: string;
  title: string;
  description: string | null;
  statusLabel: string;
  assignee: string;
  createdLabel: string;
  rangeLabel: string;
  series: CaseSeries[];
};
