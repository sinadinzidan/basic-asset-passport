import { IconFocusCentered, IconGhost2, IconHome } from '@tabler/icons-react';
import type { ReactNode } from 'react';

import { REASON_LABEL } from '../../../constants/labels';
import {
  CAD_ONLY_DESCRIPTION,
  CAD_ONLY_TITLE,
  CONNECTION_HINT,
  FIT_SCENE_LABEL,
  RENDERER_FAILED_DESCRIPTION,
  RENDERER_FAILED_TITLE,
  SCENE_LOAD_FAILED_TITLE,
  SCENE_LOADING_MESSAGE,
  TOOLBAR_LABEL,
  XRAY_LABEL,
  ZOOM_TO_PICK_LABEL,
} from '../../../constants/threeD';
import { AppAlertVariant } from '../../../enums/appAlertVariant';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { TwinLoadPhase } from '../../../enums/twinLoadPhase';
import { useThreeDViewportViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDViewportViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import type { TwinNodeSelection, TwinSceneContent } from '../../../types/scene';
import type { TwinPick } from '../../../types/twin';
import type { HoverResolver } from '../../../types/twinViewer';
import { AppAlert } from '../../general/AppAlert';
import { CalloutAnchor } from '../../general/CalloutAnchor';
import { EmptyStateMessage } from '../../general/EmptyStateMessage';
import { IconActionButton } from '../../general/IconActionButton';
import { LoadingNotice } from '../../general/LoadingNotice';
import { RetryAlert } from '../../general/RetryAlert';

type TwinViewportProps = {
  scene?: TwinSceneContent;
  selectedNode?: TwinNodeSelection;
  isGhosted: boolean;
  onToggleGhost: () => void;
  onPick: (pick: TwinPick | undefined) => void;
  callout?: ReactNode;
  overlay?: ReactNode;
  resolveHover?: HoverResolver;
};

const HOVER_LABEL_CLASSES =
  'data-card__id three-d-hover-label pointer-events-none invisible absolute left-0 top-0 z-20 -translate-x-1/2 -translate-y-[calc(100%+6px)] whitespace-nowrap';

const OVERLAY_CLASSES = 'absolute inset-0 flex items-center justify-center bg-base-background/70';

export function TwinViewport({
  scene,
  selectedNode,
  isGhosted,
  onToggleGhost,
  onPick,
  callout,
  overlay,
  resolveHover,
}: TwinViewportProps) {
  const {
    setContainerElement,
    setCalloutElement,
    setHoverLabelElement,
    phase,
    isReady,
    loadError,
    rendererError,
    retryLoad,
    focusSelection,
    focusModel,
  } = useThreeDViewportViewModel({
    scene,
    selectedNode,
    isGhosted,
    onPick,
    resolveHover,
  });
  const hasCalloutToShow = callout !== undefined && selectedNode !== undefined;
  const hasCallout = isReady && hasCalloutToShow;
  const isCalloutDocked =
    hasCalloutToShow &&
    (rendererError !== undefined ||
      phase === TwinLoadPhase.FAILED ||
      phase === TwinLoadPhase.UNSUPPORTED);
  const rendererReason = getErrorReason(rendererError);

  return (
    <div
      data-viewer-workspace
      className="relative size-full min-h-[420px] overflow-hidden bg-(--three-d-background)"
    >
      <div className="absolute inset-0">
        <div ref={setContainerElement} data-twin-canvas className="size-full" />
      </div>

      {hasCallout ? (
        <div
          ref={setCalloutElement}
          data-twin-callout
          className="pointer-events-none invisible absolute left-0 top-0 z-10"
        >
          <CalloutAnchor>{callout}</CalloutAnchor>
        </div>
      ) : null}

      {isCalloutDocked ? (
        <div
          data-twin-docked-callout
          className="pointer-events-none absolute bottom-3 left-3 top-3 z-30 flex items-end [--callout-max-height:100%]"
        >
          {callout}
        </div>
      ) : null}

      {isReady ? (
        <span
          ref={setHoverLabelElement}
          data-twin-hover-label
          aria-hidden
          className={HOVER_LABEL_CLASSES}
        />
      ) : null}

      {rendererError ? (
        <div className={OVERLAY_CLASSES}>
          <AppAlert variant={AppAlertVariant.ERROR} title={RENDERER_FAILED_TITLE}>
            <p>{RENDERER_FAILED_DESCRIPTION}</p>
            {rendererReason ? (
              <p className="mt-1 break-words text-muted-foreground">
                {REASON_LABEL}: {rendererReason}
              </p>
            ) : null}
          </AppAlert>
        </div>
      ) : null}

      {phase === TwinLoadPhase.LOADING ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <LoadingNotice message={SCENE_LOADING_MESSAGE} variant={LoadingNoticeVariant.CARD} />
        </div>
      ) : null}

      {phase === TwinLoadPhase.UNSUPPORTED ? (
        <div className={OVERLAY_CLASSES}>
          <EmptyStateMessage title={CAD_ONLY_TITLE} description={CAD_ONLY_DESCRIPTION} />
        </div>
      ) : null}

      {phase === TwinLoadPhase.FAILED ? (
        <div className={OVERLAY_CLASSES}>
          <RetryAlert
            title={SCENE_LOAD_FAILED_TITLE}
            description={CONNECTION_HINT}
            reason={getErrorReason(loadError)}
            isRetrying={false}
            onRetry={retryLoad}
          />
        </div>
      ) : null}

      {isReady ? (
        <div
          role="toolbar"
          aria-label={TOOLBAR_LABEL}
          aria-orientation="horizontal"
          className="three-d-tools"
        >
          <IconActionButton
            label={ZOOM_TO_PICK_LABEL}
            icon={<IconFocusCentered aria-hidden className="size-4" />}
            isDisabled={selectedNode === undefined}
            onClick={focusSelection}
          />
          <IconActionButton
            label={FIT_SCENE_LABEL}
            icon={<IconHome aria-hidden className="size-4" />}
            onClick={focusModel}
          />
          <IconActionButton
            label={XRAY_LABEL}
            icon={<IconGhost2 aria-hidden className="size-4" />}
            isPressed={isGhosted}
            onClick={onToggleGhost}
          />
        </div>
      ) : null}
      {overlay ? (
        <div
          data-twin-overlay
          className="pointer-events-none absolute inset-x-4 top-4 z-40 flex justify-center"
        >
          {overlay}
        </div>
      ) : null}
    </div>
  );
}
