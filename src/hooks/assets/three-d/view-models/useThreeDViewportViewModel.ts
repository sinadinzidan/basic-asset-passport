import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { DOCUMENT_CLASS_ATTRIBUTE } from '../../../../constants/threeD';
import { TwinLoadPhase } from '../../../../enums/twinLoadPhase';
import { getErrorReason } from '../../../../lib/errorReason';
import { placeAnchoredCallout, readViewerInsets } from '../../../../lib/placeAnchoredCallout';
import { readSceneBackground } from '../../../../lib/sceneBackground';
import { toError } from '../../../../lib/toError';
import {
  createTwinRuntime,
  type TwinRuntime,
  type TwinRuntimeOptions,
} from '../../../../lib/twin/twinRuntime';
import type { TwinNodeSelection, TwinSceneContent } from '../../../../types/scene';
import type { CriticalityPinAnchor, TwinPick } from '../../../../types/twin';
import type { HoverResolver } from '../../../../types/twinViewer';
import { useThreeDClient } from '../useThreeDClient';

type ViewportRuntime = Pick<
  TwinRuntime,
  | 'load'
  | 'setGhosted'
  | 'selectNode'
  | 'setCallout'
  | 'setHoverResolver'
  | 'setHoverLabel'
  | 'setCriticalityLayer'
  | 'setCriticalityPins'
  | 'setBackground'
  | 'focusSelection'
  | 'focusModel'
  | 'dispose'
>;

type DocumentObserver = Pick<MutationObserver, 'observe' | 'disconnect'>;

const defaultDeps: {
  createTwinRuntime: (options: TwinRuntimeOptions) => ViewportRuntime;
  createMutationObserver: (callback: MutationCallback) => DocumentObserver;
} = {
  createTwinRuntime,
  createMutationObserver: (callback) => new MutationObserver(callback),
};

export type UseThreeDViewportViewModelContextType = typeof defaultDeps;
export const UseThreeDViewportViewModelContext =
  createContext<UseThreeDViewportViewModelContextType>(defaultDeps);

type UseThreeDViewportViewModelProps = {
  scene?: TwinSceneContent;
  selectedNode?: TwinNodeSelection;
  isGhosted: boolean;
  hasCallout: boolean;
  onPick?: (pick: TwinPick | undefined) => void;
  resolveHover?: HoverResolver;
  criticalityPins?: CriticalityPinAnchor[];
};

const NO_CRITICALITY_PINS: CriticalityPinAnchor[] = [];

export function useThreeDViewportViewModel({
  scene,
  selectedNode,
  isGhosted,
  hasCallout,
  onPick,
  resolveHover,
  criticalityPins = NO_CRITICALITY_PINS,
}: UseThreeDViewportViewModelProps) {
  const { createTwinRuntime, createMutationObserver } = useContext(
    UseThreeDViewportViewModelContext,
  );
  const client = useThreeDClient();

  const [containerElement, setContainerElement] = useState<HTMLElement | null>(null);
  const [calloutElement, setCalloutElement] = useState<HTMLElement | null>(null);
  const [hoverLabelElement, setHoverLabelElement] = useState<HTMLElement | null>(null);
  const [criticalityLayerElement, setCriticalityLayerElement] = useState<HTMLElement | null>(null);
  const [runtime, setRuntime] = useState<ViewportRuntime | undefined>(undefined);
  const [phase, setPhase] = useState(TwinLoadPhase.IDLE);
  const [loadError, setLoadError] = useState<Error | undefined>(undefined);
  const [rendererError, setRendererError] = useState<Error | undefined>(undefined);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const pickReference = useRef(onPick);

  const selectedRevisionId = selectedNode?.revisionId;
  const selectedNodeId = selectedNode?.nodeId;
  const isReady = phase === TwinLoadPhase.READY;
  const hasCalloutToShow = hasCallout && selectedNode !== undefined;
  const hasViewerFailed =
    rendererError !== undefined ||
    phase === TwinLoadPhase.FAILED ||
    phase === TwinLoadPhase.UNSUPPORTED;

  useEffect(() => {
    pickReference.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!containerElement) return undefined;

    let isCancelled = false;
    let created: ViewportRuntime | undefined;
    let observer: DocumentObserver | undefined;

    client
      .createViewer(containerElement)
      .then((viewer) => {
        if (isCancelled) {
          viewer.dispose();

          return;
        }

        created = createTwinRuntime({
          viewer,
          frames: client.frames,
          background: readSceneBackground(containerElement),
          onPick: (pick) => pickReference.current?.(pick),
          onPhase: (nextPhase, error) => {
            setPhase(nextPhase);
            setLoadError(error);
          },
          placeCallout: (element, anchor, size) =>
            placeAnchoredCallout(element, anchor, size, readViewerInsets(containerElement)),
        });

        const runtimeInUse = created;

        observer = createMutationObserver(() =>
          runtimeInUse.setBackground(readSceneBackground(containerElement)),
        );
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: [DOCUMENT_CLASS_ATTRIBUTE],
        });
        setRuntime(runtimeInUse);
      })
      .catch((error: unknown) => {
        if (!isCancelled) setRendererError(toError(error));
      });

    return () => {
      isCancelled = true;
      observer?.disconnect();
      created?.dispose();
    };
  }, [client, containerElement, createTwinRuntime, createMutationObserver]);

  useEffect(() => {
    if (runtime && scene) void runtime.load(scene);
  }, [runtime, scene, loadAttempt]);

  useEffect(() => {
    runtime?.setGhosted(isGhosted);
  }, [runtime, isGhosted]);

  useEffect(() => {
    void runtime?.selectNode(
      selectedRevisionId === undefined || selectedNodeId === undefined
        ? undefined
        : { revisionId: selectedRevisionId, nodeId: selectedNodeId },
    );
  }, [runtime, selectedRevisionId, selectedNodeId]);

  useEffect(() => {
    runtime?.setCallout(calloutElement ?? undefined);
  }, [runtime, calloutElement]);

  useEffect(() => {
    runtime?.setHoverResolver(resolveHover);
  }, [runtime, resolveHover]);

  useEffect(() => {
    runtime?.setHoverLabel(hoverLabelElement ?? undefined);
  }, [runtime, hoverLabelElement]);

  useEffect(() => {
    runtime?.setCriticalityLayer(criticalityLayerElement ?? undefined);
  }, [runtime, criticalityLayerElement]);

  useEffect(() => {
    runtime?.setCriticalityPins(criticalityPins);
  }, [runtime, criticalityPins]);

  return {
    setContainerElement,
    setCalloutElement,
    setHoverLabelElement,
    setCriticalityLayerElement,
    phase,
    isReady,
    isCalloutAnchored: isReady && hasCalloutToShow,
    isCalloutDocked: hasCalloutToShow && hasViewerFailed,
    loadError,
    loadReason: getErrorReason(loadError),
    rendererError,
    rendererReason: getErrorReason(rendererError),
    retryLoad: () => setLoadAttempt((attempt) => attempt + 1),
    focusSelection: () => runtime?.focusSelection(),
    focusModel: () => runtime?.focusModel(),
  };
}
