import type { TimeseriesPreview } from './timeseries';

type CalloutSeriesLatest = {
  value: number;
  age: string;
};

export type CalloutSeriesItem = {
  key: string;
  name: string;
  description: string | undefined;
  unit: string | null;
  preview: TimeseriesPreview;
  latest: CalloutSeriesLatest | undefined;
  canOpenChart: boolean;
};
