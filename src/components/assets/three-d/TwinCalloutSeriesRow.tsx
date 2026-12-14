import {
  CALLOUT_MINIMUM_TREND_POINTS,
  CALLOUT_NO_VALUE,
  CALLOUT_SERIES_NO_DATA,
  CALLOUT_SERIES_NOT_NUMERIC,
  CALLOUT_SERIES_TREND_FAILED,
  CALLOUT_SPARKLINE_SIZE,
} from '../../../constants/threeD';
import { TimeseriesPreviewKind } from '../../../enums/timeseriesPreviewKind';
import { buildSparkline, formatTrendValue } from '../../../lib/timeseriesTrend';
import type { CalloutSeriesItem } from '../../../types/threeDCallout';

type TwinCalloutSeriesRowProps = {
  item: CalloutSeriesItem;
};

const NOTE_BY_PREVIEW_KIND: Partial<Record<TimeseriesPreviewKind, string>> = {
  [TimeseriesPreviewKind.EMPTY]: CALLOUT_SERIES_NO_DATA,
  [TimeseriesPreviewKind.NON_NUMERIC]: CALLOUT_SERIES_NOT_NUMERIC,
  [TimeseriesPreviewKind.UNAVAILABLE]: CALLOUT_SERIES_TREND_FAILED,
};

export function TwinCalloutSeriesRow({ item }: TwinCalloutSeriesRowProps) {
  const { name, description, unit, preview, latest } = item;
  const sparkline =
    preview.kind === TimeseriesPreviewKind.READY &&
    preview.points.length >= CALLOUT_MINIMUM_TREND_POINTS
      ? buildSparkline(preview.points, CALLOUT_SPARKLINE_SIZE)
      : null;
  const note = NOTE_BY_PREVIEW_KIND[preview.kind];

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 px-4 py-2">
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-mono text-xs font-medium tracking-wide" title={name}>
          {name}
        </span>
        {description ? (
          <span className="truncate text-xs text-muted-foreground" title={description}>
            {description}
          </span>
        ) : null}
        <span className="mt-0.5 truncate font-mono text-lg font-semibold leading-6 tabular-nums">
          {latest ? formatTrendValue(latest.value) : CALLOUT_NO_VALUE}
          {latest && unit ? (
            <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
          ) : null}
        </span>
        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          {latest ? latest.age : note}
        </span>
      </div>
      {sparkline ? (
        <svg
          aria-hidden
          className="trend-chart"
          width={CALLOUT_SPARKLINE_SIZE.width}
          height={CALLOUT_SPARKLINE_SIZE.height}
          viewBox={`0 0 ${CALLOUT_SPARKLINE_SIZE.width} ${CALLOUT_SPARKLINE_SIZE.height}`}
        >
          <path className="trend-chart__line" d={sparkline.linePath} />
          <circle
            className="trend-chart__dot"
            cx={sparkline.lastPoint.x}
            cy={sparkline.lastPoint.y}
            r="2.5"
          />
        </svg>
      ) : null}
    </li>
  );
}
