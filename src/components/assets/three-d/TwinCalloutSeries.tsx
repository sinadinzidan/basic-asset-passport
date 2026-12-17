import {
  CALLOUT_SERIES_EMPTY_MESSAGE,
  CALLOUT_SERIES_ERROR_MESSAGE,
  CALLOUT_SERIES_HINT,
  CALLOUT_SERIES_LABEL,
  CALLOUT_SERIES_LOADING_MESSAGE,
  CALLOUT_SERIES_MORE_MESSAGE,
  CONNECTION_HINT,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import type { CalloutSeriesItem } from '../../../types/threeDCallout';
import { EmptyStateMessage, LoadingNotice, RetryAlert } from '../../general';

import { TwinCalloutSeriesRow } from './TwinCalloutSeriesRow';

type TwinCalloutSeriesProps = {
  items: CalloutSeriesItem[];
  hasMore: boolean;
  isLoading: boolean;
  isEmpty: boolean;
  hasFailed: boolean;
  reason: string | null;
  isRetrying: boolean;
  onRetry: () => void;
  onOpenChart: (seriesKey: string) => void;
};

export function TwinCalloutSeries({
  items,
  hasMore,
  isLoading,
  isEmpty,
  hasFailed,
  reason,
  isRetrying,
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
        <div className="px-4 py-2">
          <RetryAlert
            title={CALLOUT_SERIES_ERROR_MESSAGE}
            description={CONNECTION_HINT}
            reason={reason}
            isRetrying={isRetrying}
            onRetry={onRetry}
          />
        </div>
      ) : null}
      {isLoading ? (
        <LoadingNotice
          message={CALLOUT_SERIES_LOADING_MESSAGE}
          variant={LoadingNoticeVariant.INLINE}
          className="px-4 py-2"
        />
      ) : null}
      {isEmpty ? (
        <EmptyStateMessage title={CALLOUT_SERIES_EMPTY_MESSAGE} className="px-4 py-2" isCompact />
      ) : null}
      {items.length > 0 ? (
        <ul className="divide-y divide-default">
          {items.map((item) => (
            <TwinCalloutSeriesRow key={item.key} item={item} onOpenChart={onOpenChart} />
          ))}
        </ul>
      ) : null}
      {hasMore ? (
        <p className="border-t border-default px-4 py-2 text-sm text-muted-foreground">
          {CALLOUT_SERIES_MORE_MESSAGE}
        </p>
      ) : null}
    </section>
  );
}
