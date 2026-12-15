import {
  CASES_EMPTY_DESCRIPTION,
  CASES_EMPTY_TITLE,
  CASES_ERROR_DESCRIPTION,
  CASES_ERROR_TITLE,
  CASES_LOADING_MESSAGE,
  SHOW_MORE_CASES_LABEL,
} from '../../../constants/cases';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { useAssetCaseListViewModel } from '../../../hooks/assets/cases/view-models/useAssetCaseListViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import { EmptyStateMessage, LoadingNotice, RetryAlert, ShowMoreButton } from '../../general';

import { AssetCaseItem } from './AssetCaseItem';

export function AssetCases() {
  const { cases, hasMore, isLoadingMore, error, isError, isFetching, isPending, retry, showMore } =
    useAssetCaseListViewModel();

  if (isPending) {
    return (
      <LoadingNotice
        className="p-6"
        message={CASES_LOADING_MESSAGE}
        variant={LoadingNoticeVariant.CARD}
      />
    );
  }

  if (isError) {
    return (
      <RetryAlert
        title={CASES_ERROR_TITLE}
        description={CASES_ERROR_DESCRIPTION}
        reason={getErrorReason(error)}
        isRetrying={isFetching}
        onRetry={retry}
      />
    );
  }

  if (cases.length === 0) {
    return <EmptyStateMessage title={CASES_EMPTY_TITLE} description={CASES_EMPTY_DESCRIPTION} />;
  }

  return (
    <div className="flex flex-col gap-5">
      {cases.map((item) => (
        <AssetCaseItem key={item.key} item={item} />
      ))}
      {hasMore ? (
        <ShowMoreButton
          label={SHOW_MORE_CASES_LABEL}
          isLoading={isLoadingMore}
          onShowMore={showMore}
        />
      ) : null}
    </div>
  );
}
