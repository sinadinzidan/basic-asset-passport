export type CaseListItem = {
  key: string;
  title: string;
  description: string | null;
  statusLabel: string;
  assignee: string;
  createdLabel: string;
  rangeLabel: string;
  seriesNames: string[];
};
