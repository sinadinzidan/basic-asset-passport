import type { ReactNode } from 'react';

import {
  CHILD_ASSETS_FAILED_TITLE,
  CHILD_ASSETS_LOADING_MESSAGE,
  CONNECTION_HINT,
  NO_CHILD_ASSETS_MESSAGE,
  SEE_MORE_ASSETS_LABEL,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { getErrorReason } from '../../../lib/errorReason';
import type { AssetListItem } from '../../../types/asset';
import type { ThreeDAssetChildRowsState } from '../../../types/threeDAssetTree';
import { EmptyStateMessage, LoadingNotice, RetryAlert, ShowMoreButton } from '../../general';

type ThreeDAssetChildRowsProps = {
  rows: ThreeDAssetChildRowsState;
  renderChild: (child: AssetListItem) => ReactNode;
};

export function ThreeDAssetChildRows({ rows, renderChild }: ThreeDAssetChildRowsProps) {
  const {
    children,
    isChildListEmpty,
    canSeeMore,
    isLoadingMore,
    error,
    isFetching,
    isPending,
    seeMore,
    retry,
  } = rows;

  return (
    <ul className="ml-5 divide-y border-t border-l">
      {children.map(renderChild)}
      {isPending ? (
        <li>
          <LoadingNotice
            message={CHILD_ASSETS_LOADING_MESSAGE}
            variant={LoadingNoticeVariant.INLINE}
            className="px-5 py-3"
          />
        </li>
      ) : null}
      {isChildListEmpty ? (
        <li>
          <EmptyStateMessage title={NO_CHILD_ASSETS_MESSAGE} className="px-5 py-3" isCompact />
        </li>
      ) : null}
      {error ? (
        <li>
          <RetryAlert
            title={CHILD_ASSETS_FAILED_TITLE}
            description={CONNECTION_HINT}
            reason={getErrorReason(error)}
            isRetrying={isFetching}
            onRetry={retry}
          />
        </li>
      ) : null}
      {!error && canSeeMore ? (
        <li className="px-5 py-2">
          <ShowMoreButton
            label={SEE_MORE_ASSETS_LABEL}
            isLoading={isLoadingMore}
            onShowMore={seeMore}
            isCompact
          />
        </li>
      ) : null}
    </ul>
  );
}
