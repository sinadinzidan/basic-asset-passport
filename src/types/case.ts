import type { CaseStatus } from '../enums/caseStatus';

import type { TimeseriesIdentifier } from './timeseries';

export type AssetCase = {
  space: string;
  externalId: string;
  title: string;
  description: string | null;
  status: CaseStatus;
  assignee: string | null;
  author: string | null;
  createdTime: number;
  rangeStart: number | null;
  rangeEnd: number | null;
  timeseries: TimeseriesIdentifier[];
};

export type NewAssetCase = {
  title: string;
  description: string;
  assignee: string;
  timeseries: TimeseriesIdentifier[];
  rangeStart: number;
  rangeEnd: number;
};
