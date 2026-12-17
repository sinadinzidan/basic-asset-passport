import type { TimeseriesPreviewKind } from '../enums/timeseriesPreviewKind';

import type { AssetInstanceDetails } from './asset';

export type TimeseriesIdentifier = Pick<AssetInstanceDetails, 'space' | 'externalId'>;

export type TimeseriesPoint = { timestamp: number; value: number };

export type SparklineGeometry = {
  linePath: string;
  areaPath: string;
  lastPoint: { x: number; y: number };
  gridLines: number[];
};

export type TimeseriesTrend = TimeseriesIdentifier & {
  points: TimeseriesPoint[];
  hasFailed?: boolean;
};

export type TimeseriesTrendWindow = {
  from: number;
  to: number;
  granularity: string;
  limit?: number;
};

export type TimeseriesTrends = {
  trends: Map<string, TimeseriesTrend>;
  fetchedAt: number;
};

export type TimeseriesTrendsQueryOptions = {
  windowMs: number;
  granularity: string;
  staleTimeMs?: number;
  refetchIntervalMs?: number;
};

export type TimeseriesTrendOptions = {
  isStrict?: boolean;
};

export interface TimeseriesContextType {
  project: string;
  isSimulated?: boolean;
  getTrends: (
    identifiers: TimeseriesIdentifier[],
    window: TimeseriesTrendWindow,
    options?: TimeseriesTrendOptions,
  ) => Promise<TimeseriesTrend[]>;
}

export type TimeseriesPreview =
  | { kind: TimeseriesPreviewKind.LOADING }
  | { kind: TimeseriesPreviewKind.READY; points: TimeseriesPoint[] }
  | { kind: TimeseriesPreviewKind.EMPTY }
  | { kind: TimeseriesPreviewKind.NON_NUMERIC }
  | { kind: TimeseriesPreviewKind.UNAVAILABLE };
