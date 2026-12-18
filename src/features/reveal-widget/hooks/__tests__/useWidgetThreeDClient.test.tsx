import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeCogniteSdkWrapper } from '../../../../__mocks__/CogniteSdkWrapper';
import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDClient, makeTwinScene } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import type { ThreeDContextType } from '../../../../types/threeDContext';
import type { WidgetViewerRequest } from '../../types/revealWidget';
import {
  useWidgetThreeDClient,
  UseWidgetThreeDClientContext,
  type UseWidgetThreeDClientContextType,
} from '../useWidgetThreeDClient';

describe(useWidgetThreeDClient.name, () => {
  let baseClient: ThreeDContextType;
  let deps: UseWidgetThreeDClientContextType;
  let createRevealWidgetViewer: (
    request: WidgetViewerRequest,
  ) => ReturnType<ThreeDContextType['createViewer']>;

  beforeEach(() => {
    baseClient = makeThreeDClient();
    createRevealWidgetViewer = vi.fn(() => Promise.resolve(buildFakeTwinViewer()));
    deps = {
      loadWidgetEngine: vi.fn(() => Promise.resolve({ createRevealWidgetViewer })),
      isCoreDataModelOnly: true,
    };
  });

  it('keeps the data access of the 3D client it replaces', async () => {
    const { result } = renderHook(() => useWidgetThreeDClient(), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.project).toBe(baseClient.project));
    expect(result.current.instances).toBe(baseClient.instances);
    expect(result.current.frames).toBe(baseClient.frames);
  });

  it('creates its viewers with the Reveal widget instead of the direct viewer', async () => {
    const container = document.createElement('div');
    const sdk = makeOfflineSdkClient();
    const { result } = renderHook(() => useWidgetThreeDClient(), { wrapper: makeWrapper(sdk) });

    await waitFor(() => expect(result.current.project).toBe(baseClient.project));
    await result.current.createViewer(container);

    expect(baseClient.createViewer).not.toHaveBeenCalled();
    expect(createRevealWidgetViewer).toHaveBeenCalledWith(
      expect.objectContaining({ container, sdk, isCoreDataModelOnly: true }),
    );
  });

  it('tells the widget viewer which scene is selected', async () => {
    const selected = makeTwinScene({ key: 'scene:utilities', name: 'Utilities' });
    const { result } = renderHook(() => useWidgetThreeDClient(), {
      wrapper: makeWrapper(makeOfflineSdkClient(), [makeTwinScene(), selected], selected.key),
    });

    await waitFor(() => expect(result.current.project).toBe(baseClient.project));
    await result.current.createViewer(document.createElement('div'));

    const [request] = vi.mocked(createRevealWidgetViewer).mock.calls[0];

    await waitFor(() => expect(request.getScene()).toEqual(selected));
  });

  it('keeps the same client between renders so the viewer is not rebuilt', async () => {
    const { result, rerender } = renderHook(() => useWidgetThreeDClient(), {
      wrapper: makeWrapper(),
    });

    await waitFor(() => expect(result.current.project).toBe(baseClient.project));

    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  function makeWrapper(
    sdk = makeOfflineSdkClient(),
    scenes = [makeTwinScene()],
    twinScene?: string,
  ): ComponentType<{ children: ReactNode }> {
    const SdkWrapper = makeCogniteSdkWrapper(sdk);
    const ThreeDWrapper = makeThreeDWrapper({
      client: baseClient,
      sceneRepository: { listScenes: () => Promise.resolve(scenes) },
      store: makeNavigationStore({ twinScene }),
    });

    return function WidgetClientWrapper({ children }) {
      return (
        <SdkWrapper>
          <ThreeDWrapper>
            <UseWidgetThreeDClientContext.Provider value={deps}>
              {children}
            </UseWidgetThreeDClientContext.Provider>
          </ThreeDWrapper>
        </SdkWrapper>
      );
    };
  }
});
