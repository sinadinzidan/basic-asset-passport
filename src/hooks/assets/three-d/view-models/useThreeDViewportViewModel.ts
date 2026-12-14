import { useEffect, useRef, useState } from 'react';

import { DOCUMENT_CLASS_ATTRIBUTE } from '../../../../constants/threeD';
import { TwinLoadPhase } from '../../../../enums/twinLoadPhase';
import { placeAnchoredCallout, readViewerInsets } from '../../../../lib/placeAnchoredCallout';
import { readSceneBackground } from '../../../../lib/sceneBackground';
import { TwinRuntime } from '../../../../lib/twin/twinRuntime';
import type { TwinNodeSelection, TwinSceneContent } from '../../../../types/scene';
import type { TwinPick } from '../../../../types/twin';
import type { HoverResolver } from '../../../../types/twinViewer';
import { useThreeDClient } from '../useThreeDClient';

type UseThreeDViewportViewModelProps = {
  scene?: TwinSceneContent;
  selectedNode?: TwinNodeSelection;
  isGhosted: boolean;
  onPick: (pick: TwinPick | undefined) => void;
  resolveHover?: HoverResolver;
};

export function useThreeDViewportViewModel({
  scene,
  selectedNode,
  isGhosted,
  onPick,
  resolveHover,
}: UseThreeDViewportViewModelProps) {
  const client = useThreeDClient();
  const pickReference = useRef(onPick);
  const [containerElement, setContainerElement] = useState<HTMLElement | null>(null);
  const [calloutElement, setCalloutElement] = useState<HTMLElement | null>(null);
  const [hoverLabelElement, setHoverLabelElement] = useState<HTMLElement | null>(null);
  const [runtime, setRuntime] = useState<TwinRuntime | undefined>(undefined);
  const [phase, setPhase] = useState(TwinLoadPhase.IDLE);
  const [loadError, setLoadError] = useState<Error | undefined>(undefined);
  const [rendererError, setRendererError] = useState<Error | undefined>(undefined);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const selectedRevisionId = selectedNode?.revisionId;
  const selectedNodeId = selectedNode?.nodeId;

  useEffect(() => {
    pickReference.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!containerElement) return undefined;

    let isCancelled = false;
    let created: TwinRuntime | undefined;
    let observer: MutationObserver | undefined;

    client
      .createViewer(containerElement)
      .then((viewer) => {
        if (isCancelled) {
          viewer.dispose();

          return;
        }

        created = new TwinRuntime({
          viewer,
          frames: client.frames,
          background: readSceneBackground(containerElement),
          onPick: (pick) => pickReference.current(pick),
          onPhase: (nextPhase, error) => {
            setPhase(nextPhase);
            setLoadError(error);
          },
          placeCallout: (element, anchor, size) =>
            placeAnchoredCallout(element, anchor, size, readViewerInsets(containerElement)),
        });

        const runtimeInUse = created;

        observer = new MutationObserver(() =>
          runtimeInUse.setBackground(readSceneBackground(containerElement)),
        );
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: [DOCUMENT_CLASS_ATTRIBUTE],
        });
        setRuntime(runtimeInUse);
      })
      .catch((error: unknown) => {
        if (!isCancelled)
          setRendererError(error instanceof Error ? error : new Error(String(error)));
      });

    return () => {
      isCancelled = true;
      observer?.disconnect();
      created?.dispose();
    };
  }, [client, containerElement]);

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

  return {
    setContainerElement,
    setCalloutElement,
    setHoverLabelElement,
    phase,
    isReady: phase === TwinLoadPhase.READY,
    loadError,
    rendererError,
    retryLoad: () => setLoadAttempt((attempt) => attempt + 1),
    focusSelection: () => runtime?.focusSelection(),
    focusModel: () => runtime?.focusModel(),
  };
}
