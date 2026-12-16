import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';

import {
  ARROW_DOWN_KEY,
  ARROW_LEFT_KEY,
  ARROW_RIGHT_KEY,
  ARROW_UP_KEY,
  EQUALS_KEY,
  MINUS_KEY,
  PLUS_KEY,
  ZERO_KEY,
} from '../../constants/keyboard';
import {
  DEFAULT_CANVAS_VIEW,
  fitView,
  panBy,
  wheelZoomFactor,
  zoomAt,
  type CanvasSize,
  type CanvasView,
  type CanvasZoomLimits,
} from '../../lib/canvasView';

export type WhiteboardOptions = {
  limits: CanvasZoomLimits;
  step: number;
  fitPadding: number;
  dragThreshold: number;
  keyPanStep: number;
  fitKey: string;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  startView: CanvasView;
  isPanning: boolean;
};

const PRIMARY_BUTTON = 0;
const shouldCaptureWheel = true;
const HALF = 2;

function measureViewport(element: HTMLElement): CanvasSize {
  return { width: element.clientWidth, height: element.clientHeight };
}

function measureContent(element: HTMLElement): CanvasSize {
  return { width: element.offsetWidth, height: element.offsetHeight };
}

function observeResize(element: HTMLElement, onResize: () => void): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;

  const observer = new ResizeObserver(onResize);

  observer.observe(element);

  return () => observer.disconnect();
}

const defaultDeps = { measureViewport, measureContent, observeResize };

export type UseWhiteboardViewContextType = typeof defaultDeps;
export const UseWhiteboardViewContext = createContext<UseWhiteboardViewContextType>(defaultDeps);

export function useWhiteboardView({
  limits,
  step,
  fitPadding,
  dragThreshold,
  keyPanStep,
  fitKey,
}: WhiteboardOptions) {
  const { measureViewport, measureContent, observeResize } = useContext(UseWhiteboardViewContext);
  const [view, setView] = useState<CanvasView>(DEFAULT_CANVAS_VIEW);
  const [isPanning, setIsPanning] = useState(false);
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const contentReference = useRef<HTMLDivElement | null>(null);
  const drag = useRef<DragState | null>(null);
  const wasDragged = useRef(false);
  const isFollowingContent = useRef(true);

  const fit = useCallback((): void => {
    const content = contentReference.current;

    if (!viewport || !content) return;

    isFollowingContent.current = true;
    setView(fitView(measureContent(content), measureViewport(viewport), fitPadding, limits));
  }, [fitPadding, limits, measureContent, measureViewport, viewport]);

  useEffect(() => {
    fit();
  }, [fit, fitKey]);

  useEffect(() => {
    const content = contentReference.current;

    if (!viewport || !content) return undefined;

    return observeResize(content, () => {
      if (isFollowingContent.current) fit();
    });
  }, [fit, observeResize, viewport]);

  function moveView(next: (current: CanvasView) => CanvasView): void {
    isFollowingContent.current = false;
    setView(next);
  }

  useEffect(() => {
    if (!viewport) return undefined;

    const element = viewport;

    function handleWheel(event: WheelEvent): void {
      event.preventDefault();
      event.stopPropagation();

      const bounds = element.getBoundingClientRect();
      const point = {
        x: finiteOrZero(event.clientX) - bounds.left,
        y: finiteOrZero(event.clientY) - bounds.top,
      };

      isFollowingContent.current = false;
      setView((current) =>
        zoomAt(current, current.scale * wheelZoomFactor(event.deltaY), point, limits),
      );
    }

    element.addEventListener('wheel', handleWheel, shouldCaptureWheel);

    return () => element.removeEventListener('wheel', handleWheel, shouldCaptureWheel);
  }, [limits, viewport]);

  function zoomByStep(factor: number): void {
    const size = viewport ? measureViewport(viewport) : { width: 0, height: 0 };
    const centre = { x: size.width / HALF, y: size.height / HALF };

    moveView((current) => zoomAt(current, current.scale * factor, centre, limits));
  }

  function zoomIn(): void {
    zoomByStep(step);
  }

  function zoomOut(): void {
    zoomByStep(1 / step);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>): void {
    if (event.button !== PRIMARY_BUTTON) return;

    wasDragged.current = false;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startView: view,
      isPanning: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    const current = drag.current;

    if (!current || current.pointerId !== event.pointerId) return;

    const delta = { x: event.clientX - current.startX, y: event.clientY - current.startY };

    if (!current.isPanning && Math.hypot(delta.x, delta.y) < dragThreshold) return;

    if (!current.isPanning) {
      current.isPanning = true;
      wasDragged.current = true;
      setIsPanning(true);
      capturePointer(event.currentTarget, event.pointerId);
    }

    moveView(() => panBy(current.startView, delta));
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>): void {
    if (drag.current?.pointerId !== event.pointerId) return;

    drag.current = null;
    setIsPanning(false);
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>): void {
    if (!wasDragged.current) return;

    wasDragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.target !== event.currentTarget) return;

    const pans: Record<string, { x: number; y: number }> = {
      [ARROW_LEFT_KEY]: { x: keyPanStep, y: 0 },
      [ARROW_RIGHT_KEY]: { x: -keyPanStep, y: 0 },
      [ARROW_UP_KEY]: { x: 0, y: keyPanStep },
      [ARROW_DOWN_KEY]: { x: 0, y: -keyPanStep },
    };
    const pan = pans[event.key];

    if (pan) moveView((current) => panBy(current, pan));
    else if (event.key === PLUS_KEY || event.key === EQUALS_KEY) zoomIn();
    else if (event.key === MINUS_KEY) zoomOut();
    else if (event.key === ZERO_KEY) fit();
    else return;

    event.preventDefault();
  }

  return {
    view,
    isPanning,
    viewportRef: setViewport,
    contentRef: contentReference,
    canZoomIn: view.scale < limits.max,
    canZoomOut: view.scale > limits.min,
    zoomIn,
    zoomOut,
    fit,
    handlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onClickCapture: handleClickCapture,
      onKeyDown: handleKeyDown,
    },
  };
}

function capturePointer(element: Element, pointerId: number): void {
  if (typeof element.setPointerCapture === 'function') element.setPointerCapture(pointerId);
}

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}
