export enum CaseStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  CLOSED = 'CLOSED',
}

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  [CaseStatus.OPEN]: 'Open',
  [CaseStatus.IN_PROGRESS]: 'In progress',
  [CaseStatus.CLOSED]: 'Closed',
};

export function isCaseStatus(value: unknown): value is CaseStatus {
  return (
    value === CaseStatus.OPEN || value === CaseStatus.IN_PROGRESS || value === CaseStatus.CLOSED
  );
}
