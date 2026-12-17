import {
  CALLOUT_LOOKUP_ERROR_MESSAGE,
  CALLOUT_LOOKUP_LOADING_MESSAGE,
  CALLOUT_NOT_IN_REGISTER_MESSAGE,
  CONNECTION_HINT,
  SEE_MORE_DETAILS_LABEL,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import type { ThreeDCalloutViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDCalloutViewModel';
import { EmptyStateMessage, GeneralButton, LoadingNotice, RetryAlert } from '../../general';
import { CreateCalloutCaseAction } from '../cases';
import { ShowInDiagramAction } from '../diagrams';

type TwinCalloutActionsProps = {
  callout: Pick<
    ThreeDCalloutViewModel,
    | 'title'
    | 'isLookingUp'
    | 'hasLookupFailed'
    | 'lookupReason'
    | 'isRetryingLookup'
    | 'retryLookup'
    | 'isNotInRegister'
    | 'canOpenDetails'
    | 'openDetails'
    | 'diagramLookupAssets'
    | 'caseAsset'
    | 'caseSeries'
  >;
};

export function TwinCalloutActions({ callout }: TwinCalloutActionsProps) {
  const {
    title,
    isLookingUp,
    hasLookupFailed,
    lookupReason,
    isRetryingLookup,
    retryLookup,
    isNotInRegister,
    canOpenDetails,
    openDetails,
    diagramLookupAssets,
    caseAsset,
    caseSeries,
  } = callout;

  return (
    <footer className="pointer-events-auto flex shrink-0 flex-col gap-2 border-t border-default px-4 py-3">
      {isLookingUp ? (
        <LoadingNotice
          message={CALLOUT_LOOKUP_LOADING_MESSAGE}
          variant={LoadingNoticeVariant.CARD}
        />
      ) : null}
      {hasLookupFailed ? (
        <RetryAlert
          title={CALLOUT_LOOKUP_ERROR_MESSAGE}
          description={CONNECTION_HINT}
          reason={lookupReason}
          isRetrying={isRetryingLookup}
          onRetry={retryLookup}
        />
      ) : null}
      {isNotInRegister ? (
        <EmptyStateMessage title={CALLOUT_NOT_IN_REGISTER_MESSAGE} isCompact />
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <ShowInDiagramAction
          assets={diagramLookupAssets}
          assetName={title}
          className={caseAsset ? undefined : 'col-span-2'}
        />
        {caseAsset ? (
          <CreateCalloutCaseAction
            assetIdentifier={caseAsset}
            series={caseSeries}
            className="w-full"
          />
        ) : null}
        <GeneralButton
          type="button"
          disabled={!canOpenDetails}
          onClick={openDetails}
          className="col-span-2 w-full"
        >
          {SEE_MORE_DETAILS_LABEL}
        </GeneralButton>
      </div>
    </footer>
  );
}
