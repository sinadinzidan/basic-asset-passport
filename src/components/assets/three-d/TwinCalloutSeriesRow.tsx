import { useId } from 'react';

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
import { formatOpenChartLabel } from '../../../lib/twin/twinMessage';
import type { CalloutSeriesItem } from '../../../types/threeDCallout';

const ROW_CLASS = 'grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 px-4 py-2.5';

type TwinCalloutSeriesRowProps = {
  item: CalloutSeriesItem;
  onOpenChart: (seriesKey: string) => void;
};

const NOTE_BY_PREVIEW_KIND: Partial<Record<TimeseriesPreviewKind, string>> = {
  [TimeseriesPreviewKind.EMPTY]: CALLOUT_SERIES_NO_DATA,
  [TimeseriesPreviewKind.NON_NUMERIC]: CALLOUT_SERIES_NOT_NUMERIC,
  [TimeseriesPreviewKind.UNAVAILABLE]: CALLOUT_SERIES_TREND_FAILED,
};

export function TwinCalloutSeriesRow({ item, onOpenChart }: TwinCalloutSeriesRowProps) {
  const { name, description, unit, preview, latest, canOpenChart } = item;
  const gradientId = useId();
  const lineGradientId = `${gradientId}-line`;
  const areaGradientId = `${gradientId}-area`;
  const sparkline =
    preview.kind === TimeseriesPreviewKind.READY &&
    preview.points.length >= CALLOUT_MINIMUM_TREND_POINTS
      ? buildSparkline(preview.points, CALLOUT_SPARKLINE_SIZE)
      : null;
  const note = NOTE_BY_PREVIEW_KIND[preview.kind];

  const content = (
    <>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium" title={name}>
          {name}
        </span>
        {description ? (
          <span className="truncate text-sm text-muted-foreground" title={description}>
            {description}
          </span>
        ) : null}
        <span className="font-display mt-1 truncate text-lg font-semibold leading-6 tabular-nums">
          {latest ? formatTrendValue(latest.value) : CALLOUT_NO_VALUE}
          {latest && unit ? (
            <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>
          ) : null}
        </span>
        <span className="property-label">{latest ? latest.age : note}</span>
      </div>
      {sparkline ? (
        <svg
          aria-hidden
          className="trend-chart trend-chart--neon"
          width={CALLOUT_SPARKLINE_SIZE.width}
          height={CALLOUT_SPARKLINE_SIZE.height}
          viewBox={`0 0 ${CALLOUT_SPARKLINE_SIZE.width} ${CALLOUT_SPARKLINE_SIZE.height}`}
        >
          <defs>
            <linearGradient id={lineGradientId} x1="0" x2="1" y1="0" y2="0">
              <stop className="trend-chart__neon-start" offset="0%" />
              <stop className="trend-chart__neon-end" offset="100%" />
            </linearGradient>
            <linearGradient id={areaGradientId} x1="0" x2="0" y1="0" y2="1">
              <stop className="trend-chart__stop-top" offset="0%" />
              <stop className="trend-chart__stop-bottom" offset="100%" />
            </linearGradient>
          </defs>
          <path
            className="trend-chart__area"
            d={sparkline.areaPath}
            fill={`url(#${areaGradientId})`}
          />
          <path
            className="trend-chart__line"
            d={sparkline.linePath}
            stroke={`url(#${lineGradientId})`}
          />
          <circle
            className="trend-chart__pulse"
            cx={sparkline.lastPoint.x}
            cy={sparkline.lastPoint.y}
            r="4"
          />
          <circle
            className="trend-chart__dot"
            cx={sparkline.lastPoint.x}
            cy={sparkline.lastPoint.y}
            r="2.5"
          />
        </svg>
      ) : null}
    </>
  );

  return (
    <li>
      {canOpenChart ? (
        <button
          type="button"
          aria-label={formatOpenChartLabel(name)}
          onClick={() => onOpenChart(item.key)}
          className={`${ROW_CLASS} asset-row pointer-events-auto w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:-outline-offset-2`}
        >
          {content}
        </button>
      ) : (
        <div className={ROW_CLASS}>{content}</div>
      )}
    </li>
  );
}
