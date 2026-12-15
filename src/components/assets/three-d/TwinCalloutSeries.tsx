import { Skeleton } from '@cognite/aura/components/skeleton';

import { RETRY_LABEL } from '../../../constants/labels';
import {
  CALLOUT_SERIES_EMPTY_MESSAGE,
  CALLOUT_SERIES_ERROR_MESSAGE,
  CALLOUT_SERIES_HINT,
  CALLOUT_SERIES_LABEL,
  CALLOUT_SERIES_LOADING_MESSAGE,
  CALLOUT_SERIES_MORE_MESSAGE,
} from '../../../constants/threeD';
import type { CalloutSeriesItem } from '../../../types/threeDCallout';
import { GeneralButton } from '../../general/GeneralButton';

import { TwinCalloutSeriesRow } from './TwinCalloutSeriesRow';

type TwinCalloutSeriesProps = {
  items: CalloutSeriesItem[];
  hasMore: boolean;
  isLoading: boolean;
  hasFailed: boolean;
  onRetry: () => void;
  onOpenChart: (seriesKey: string) => void;
};

const NOTE_CLASS = 'px-4 py-2 text-sm text-muted-foreground';

export function TwinCalloutSeries({
  items,
  hasMore,
  isLoading,
  hasFailed,
  onRetry,
  onOpenChart,
}: TwinCalloutSeriesProps) {
  return (
    <section aria-label={CALLOUT_SERIES_LABEL} className="border-t border-default">
      <div className="flex flex-col gap-0.5 px-4 pb-1 pt-3">
        <span className="property-label">{CALLOUT_SERIES_LABEL}</span>
        <span className="text-sm text-muted-foreground">{CALLOUT_SERIES_HINT}</span>
      </div>
      {hasFailed ? (
        <div className={`${NOTE_CLASS} flex items-center justify-between gap-2`}>
          <span className="text-critical-foreground-strong">{CALLOUT_SERIES_ERROR_MESSAGE}</span>
          <GeneralButton
            type="button"
            variant="outline"
            size="sm"
            className="pointer-events-auto"
            onClick={onRetry}
          >
            {RETRY_LABEL}
          </GeneralButton>
        </div>
      ) : null}
      {isLoading ? (
        <div role="status" className="flex flex-col gap-2 px-4 py-2">
          <span className="sr-only">{CALLOUT_SERIES_LOADING_MESSAGE}</span>
          <Skeleton className="h-10 w-full" />
        </div>
      ) : null}
      {!hasFailed && !isLoading && items.length === 0 ? (
        <p className={NOTE_CLASS}>{CALLOUT_SERIES_EMPTY_MESSAGE}</p>
      ) : null}
      {items.length > 0 ? (
        <ul className="divide-y divide-default">
          {items.map((item) => (
            <TwinCalloutSeriesRow key={item.key} item={item} onOpenChart={onOpenChart} />
          ))}
        </ul>
      ) : null}
      {hasMore ? (
        <p className={`${NOTE_CLASS} border-t border-default`}>{CALLOUT_SERIES_MORE_MESSAGE}</p>
      ) : null}
    </section>
  );
}
