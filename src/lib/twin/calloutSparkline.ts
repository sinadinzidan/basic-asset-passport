import { CALLOUT_MINIMUM_TREND_POINTS, CALLOUT_SPARKLINE_SIZE } from '../../constants/threeD';
import { TimeseriesPreviewKind } from '../../enums/timeseriesPreviewKind';
import type { SparklineGeometry, TimeseriesPreview } from '../../types/timeseries';
import { buildSparkline } from '../timeseriesTrend';

export function toCalloutSparkline(preview: TimeseriesPreview): SparklineGeometry | null {
  if (preview.kind !== TimeseriesPreviewKind.READY) return null;

  if (preview.points.length < CALLOUT_MINIMUM_TREND_POINTS) return null;

  return buildSparkline(preview.points, CALLOUT_SPARKLINE_SIZE);
}
