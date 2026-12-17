import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildFakeTwinViewer } from '../../../../../__mocks__/fakeTwinViewer';
import { makeThreeDClient, makeTwinScene } from '../../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../../__mocks__/ThreeDTestWrapper';
import { TwinLoadPhase } from '../../../../../enums/twinLoadPhase';
import type { TwinViewerPort } from '../../../../../types/twinViewer';
import {
  UseThreeDViewportViewModelContext,
  type UseThreeDViewportViewModelContextType,
  useThreeDViewportViewModel,
} from '../useThreeDViewportViewModel';

const PICKED_NODE = { revisionId: 1, nodeId: 2 };

describe(useThreeDViewportViewModel.name, () => {
  let viewer: TwinViewerPort;

  beforeEach(() => {
    viewer = buildFakeTwinViewer();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is idle until the viewer has a place to draw', () => {
    const { result } = renderViewport();

    expect(result.current.phase).toBe(TwinLoadPhase.IDLE);
    expect(result.current.isReady).toBe(false);
  });

  it('creates the viewer in the container it is given', async () => {
    const client = makeThreeDClient(viewer);
    const container = document.createElement('div');
    const { result } = renderViewport({}, client);

    act(() => result.current.setContainerElement(container));

    await waitFor(() => expect(client.createViewer).toHaveBeenCalledWith(container));
  });

  it('loads the scene and becomes ready', async () => {
    const { result } = renderViewport({ scene: makeTwinScene() });

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(viewer.loadCadModel).toHaveBeenCalled();
  });

  it('shows the failure of a scene that does not load and loads it again on retry', async () => {
    vi.mocked(viewer.determineModelKind).mockRejectedValueOnce(new Error('403'));
    const { result } = renderViewport({ scene: makeTwinScene() });

    act(() => result.current.setContainerElement(document.createElement('div')));
    await waitFor(() => expect(result.current.phase).toBe(TwinLoadPhase.FAILED));
    expect(result.current.loadError?.message).toBe('403');
    expect(result.current.loadReason).toBe('403');

    act(() => result.current.retryLoad());

    await waitFor(() => expect(result.current.isReady).toBe(true));
  });

  it('reports a renderer that cannot start', async () => {
    const client = makeThreeDClient(viewer, {
      createViewer: vi.fn(() => Promise.reject(new Error('no webgl'))),
    });
    const { result } = renderViewport({}, client);

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.rendererError?.message).toBe('no webgl'));
    expect(result.current.rendererReason).toBe('no webgl');
  });

  it('anchors the callout of the picked asset once the scene is ready', async () => {
    const { result } = renderViewport({
      scene: makeTwinScene(),
      hasCallout: true,
      selectedNode: PICKED_NODE,
    });

    expect(result.current.isCalloutAnchored).toBe(false);

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.isCalloutAnchored).toBe(true));
    expect(result.current.isCalloutDocked).toBe(false);
  });

  it('shows no callout without a picked asset', async () => {
    const { result } = renderViewport({ scene: makeTwinScene(), hasCallout: true });

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.isReady).toBe(true));
    expect(result.current.isCalloutAnchored).toBe(false);
    expect(result.current.isCalloutDocked).toBe(false);
  });

  it('docks the callout beside the viewer when the renderer cannot start', async () => {
    const client = makeThreeDClient(viewer, {
      createViewer: vi.fn(() => Promise.reject(new Error('no webgl'))),
    });
    const { result } = renderViewport({ hasCallout: true, selectedNode: PICKED_NODE }, client);

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.isCalloutDocked).toBe(true));
    expect(result.current.isCalloutAnchored).toBe(false);
  });

  it('works without a pick handler', async () => {
    const scene = makeTwinScene();
    const { result } = renderHook(
      () => useThreeDViewportViewModel({ scene, isGhosted: false, hasCallout: false }),
      { wrapper: makeThreeDWrapper({ client: makeThreeDClient(viewer) }) },
    );

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(result.current.isReady).toBe(true));
  });

  it('disposes the viewer when the container goes away', async () => {
    const { result } = renderViewport({ scene: makeTwinScene() });

    act(() => result.current.setContainerElement(document.createElement('div')));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    act(() => result.current.setContainerElement(null));

    expect(viewer.dispose).toHaveBeenCalled();
  });

  it('disposes a viewer that was created after the container went away', async () => {
    let resolveViewer: (created: TwinViewerPort) => void = () => undefined;
    const client = makeThreeDClient(viewer, {
      createViewer: vi.fn(
        () =>
          new Promise<TwinViewerPort>((resolve) => {
            resolveViewer = resolve;
          }),
      ),
    });
    const { result } = renderViewport({}, client);

    act(() => result.current.setContainerElement(document.createElement('div')));
    act(() => result.current.setContainerElement(null));
    await act(async () => resolveViewer(viewer));

    expect(viewer.dispose).toHaveBeenCalled();
  });

  it('fits the scene on demand', async () => {
    const { result } = renderViewport({ scene: makeTwinScene() });

    act(() => result.current.setContainerElement(document.createElement('div')));
    await waitFor(() => expect(result.current.isReady).toBe(true));
    vi.mocked(viewer.setCamera).mockClear();
    vi.mocked(viewer.fitToModels).mockClear();
    act(() => result.current.focusModel());

    expect(
      vi.mocked(viewer.setCamera).mock.calls.length +
        vi.mocked(viewer.fitToModels).mock.calls.length,
    ).toBe(1);
  });

  it('follows the page theme with the runtime it creates, and stops when the container goes away', async () => {
    // Arrange
    const runtime = makeRuntime();
    const observer = { observe: vi.fn(), disconnect: vi.fn() };
    let notifyThemeChange: () => void = () => undefined;
    const deps: UseThreeDViewportViewModelContextType = {
      createTwinRuntime: vi.fn(() => runtime),
      createMutationObserver: vi.fn((callback: MutationCallback) => {
        notifyThemeChange = () => callback([], new MutationObserver(() => undefined));

        return observer;
      }),
    };
    const ThreeDWrapper = makeThreeDWrapper({ client: makeThreeDClient(viewer) });
    const { result } = renderHook(
      () => useThreeDViewportViewModel({ isGhosted: false, hasCallout: false, onPick: vi.fn() }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ThreeDWrapper>
            <UseThreeDViewportViewModelContext.Provider value={deps}>
              {children}
            </UseThreeDViewportViewModelContext.Provider>
          </ThreeDWrapper>
        ),
      },
    );

    // Act
    act(() => result.current.setContainerElement(document.createElement('div')));
    await waitFor(() => expect(observer.observe).toHaveBeenCalled());
    notifyThemeChange();
    act(() => result.current.setContainerElement(null));

    // Assert
    expect(deps.createTwinRuntime).toHaveBeenCalledWith(expect.objectContaining({ viewer }));
    expect(runtime.setBackground).toHaveBeenCalled();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(runtime.dispose).toHaveBeenCalled();
  });

  it('hands the runtime the criticality pins and the layer that holds them', async () => {
    // Arrange
    const runtime = makeRuntime();
    const deps: UseThreeDViewportViewModelContextType = {
      createTwinRuntime: vi.fn(() => runtime),
      createMutationObserver: vi.fn(() => ({ observe: vi.fn(), disconnect: vi.fn() })),
    };
    const pins = [{ key: '1:2', revisionId: 1, nodeId: 2 }];
    const layer = document.createElement('div');
    const ThreeDWrapper = makeThreeDWrapper({ client: makeThreeDClient(viewer) });
    const { result } = renderHook(
      () =>
        useThreeDViewportViewModel({
          isGhosted: false,
          hasCallout: false,
          criticalityPins: pins,
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ThreeDWrapper>
            <UseThreeDViewportViewModelContext.Provider value={deps}>
              {children}
            </UseThreeDViewportViewModelContext.Provider>
          </ThreeDWrapper>
        ),
      },
    );

    // Act
    act(() => result.current.setContainerElement(document.createElement('div')));
    act(() => result.current.setCriticalityLayerElement(layer));

    // Assert
    await waitFor(() => expect(runtime.setCriticalityPins).toHaveBeenCalledWith(pins));
    expect(runtime.setCriticalityLayer).toHaveBeenLastCalledWith(layer);
  });

  it('hands the runtime no pins when there are none to show', async () => {
    const runtime = makeRuntime();
    const deps: UseThreeDViewportViewModelContextType = {
      createTwinRuntime: vi.fn(() => runtime),
      createMutationObserver: vi.fn(() => ({ observe: vi.fn(), disconnect: vi.fn() })),
    };
    const ThreeDWrapper = makeThreeDWrapper({ client: makeThreeDClient(viewer) });
    const { result } = renderHook(
      () => useThreeDViewportViewModel({ isGhosted: false, hasCallout: false }),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ThreeDWrapper>
            <UseThreeDViewportViewModelContext.Provider value={deps}>
              {children}
            </UseThreeDViewportViewModelContext.Provider>
          </ThreeDWrapper>
        ),
      },
    );

    act(() => result.current.setContainerElement(document.createElement('div')));

    await waitFor(() => expect(runtime.setCriticalityPins).toHaveBeenCalledWith([]));
    expect(runtime.setCriticalityLayer).toHaveBeenLastCalledWith(undefined);
  });

  function renderViewport(
    props: Partial<Parameters<typeof useThreeDViewportViewModel>[0]> = {},
    client = makeThreeDClient(viewer),
  ) {
    return renderHook(
      () =>
        useThreeDViewportViewModel({
          isGhosted: false,
          hasCallout: false,
          onPick: vi.fn(),
          ...props,
        }),
      { wrapper: makeThreeDWrapper({ client }) },
    );
  }
});

function makeRuntime() {
  return {
    load: vi.fn(() => Promise.resolve()),
    setGhosted: vi.fn(),
    selectNode: vi.fn(() => Promise.resolve()),
    setCallout: vi.fn(),
    setHoverResolver: vi.fn(),
    setHoverLabel: vi.fn(),
    setCriticalityLayer: vi.fn(),
    setCriticalityPins: vi.fn(),
    setBackground: vi.fn(),
    focusSelection: vi.fn(),
    focusModel: vi.fn(),
    dispose: vi.fn(),
  };
}
