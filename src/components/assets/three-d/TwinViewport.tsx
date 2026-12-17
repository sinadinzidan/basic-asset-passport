import { Toolbar } from '@cognite/aura/components/toolbar';
import {
  IconFocusCentered,
  IconGhost2,
  IconHome,
  IconMapPinExclamation,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';

import {
  CAD_ONLY_DESCRIPTION,
  CAD_ONLY_TITLE,
  CONNECTION_HINT,
  CRITICALITY_PINS_LABEL,
  FIT_SCENE_LABEL,
  RENDERER_FAILED_DESCRIPTION,
  RENDERER_FAILED_TITLE,
  SCENE_LOAD_FAILED_TITLE,
  SCENE_LOADING_MESSAGE,
  TOOLBAR_LABEL,
  XRAY_LABEL,
  ZOOM_TO_PICK_LABEL,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { TwinLoadPhase } from '../../../enums/twinLoadPhase';
import { useThreeDViewportViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDViewportViewModel';
import type { TwinNodeSelection, TwinSceneContent } from '../../../types/scene';
import type { TwinCriticalityControls, TwinPick } from '../../../types/twin';
import type { HoverResolver } from '../../../types/twinViewer';
import { EmptyStateMessage, IconActionButton, LoadingNotice, RetryAlert } from '../../general';

import { CalloutAnchor } from './CalloutAnchor';
import { TwinCriticalityPins } from './TwinCriticalityPins';

type TwinViewportProps = {
  scene?: TwinSceneContent;
  selectedNode?: TwinNodeSelection;
  isGhosted: boolean;
  onToggleGhost: () => void;
  onPick?: (pick: TwinPick | undefined) => void;
  callout?: ReactNode;
  overlay?: ReactNode;
  notice?: ReactNode;
  resolveHover?: HoverResolver;
  criticality?: TwinCriticalityControls;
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
  notice,
  resolveHover,
  criticality,
}: TwinViewportProps) {
  const {
    setContainerElement,
    setCalloutElement,
    setHoverLabelElement,
    setCriticalityLayerElement,
    phase,
    isReady,
    isCalloutAnchored,
    isCalloutDocked,
    loadReason,
    rendererError,
    rendererReason,
    retryLoad,
    focusSelection,
    focusModel,
  } = useThreeDViewportViewModel({
    scene,
    selectedNode,
    isGhosted,
    hasCallout: callout !== undefined,
    onPick,
    resolveHover,
    criticalityPins: criticality?.pins,
  });

  return (
    <div
      data-viewer-workspace
      className="relative size-full min-h-[420px] overflow-hidden bg-(--three-d-background)"
    >
      <div className="absolute inset-0">
        <div ref={setContainerElement} data-twin-canvas className="size-full" />
      </div>

      {isReady && criticality ? (
        <TwinCriticalityPins
          pins={criticality.pins}
          layerRef={setCriticalityLayerElement}
          onPick={criticality.onPick}
        />
      ) : null}

      {isCalloutAnchored ? (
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
          <RetryAlert
            title={RENDERER_FAILED_TITLE}
            description={RENDERER_FAILED_DESCRIPTION}
            reason={rendererReason}
          />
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
            reason={loadReason}
            onRetry={retryLoad}
          />
        </div>
      ) : null}

      {isReady ? (
        <Toolbar aria-label={TOOLBAR_LABEL} floating={false} className="three-d-tools">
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
          {criticality ? (
            <IconActionButton
              label={CRITICALITY_PINS_LABEL}
              icon={<IconMapPinExclamation aria-hidden className="size-4" />}
              isPressed={criticality.isShown}
              onClick={criticality.onToggle}
            />
          ) : null}
        </Toolbar>
      ) : null}
      {notice ? (
        <div data-twin-notice className="absolute bottom-3 left-3 z-20 max-w-sm">
          {notice}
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
