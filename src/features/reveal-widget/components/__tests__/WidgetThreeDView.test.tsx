import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeCogniteSdkWrapper } from '../../../../__mocks__/CogniteSdkWrapper';
import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDClient, makeTwinScene } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { AssetsView } from '../../../../enums/assetsView';
import type { ThreeDContextType } from '../../../../types/threeDContext';
import type { TwinViewerPort } from '../../../../types/twinViewer';
import { UseWidgetThreeDClientContext } from '../../hooks/useWidgetThreeDClient';
import { UseWidgetThreeDViewModelContext } from '../../hooks/view-models/useWidgetThreeDViewModel';
import type { WidgetViewerRequest } from '../../types/revealWidget';
import { WidgetThreeDView } from '../WidgetThreeDView';

describe(WidgetThreeDView.name, () => {
  let baseClient: ThreeDContextType;
  let createRevealWidgetViewer: (request: WidgetViewerRequest) => Promise<TwinViewerPort>;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    baseClient = makeThreeDClient();
    createRevealWidgetViewer = vi.fn(() => Promise.resolve(buildFakeTwinViewer()));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the 3D view on the Reveal widget engine', async () => {
    renderView(false);

    expect(await screen.findByRole('toolbar', { name: '3D view tools' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Offshore platform' })).toBeInTheDocument();
    await waitFor(() => expect(createRevealWidgetViewer).toHaveBeenCalledTimes(1));
    expect(baseClient.createViewer).not.toHaveBeenCalled();
  });

  it('has the Reveal widget view chosen in the header switch', async () => {
    renderView(false);

    expect(await screen.findByRole('tab', { name: '3D (Reveal widget)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'false');
  });

  it('falls back to the mock viewer in mock mode', async () => {
    renderView(true);

    await waitFor(() => expect(baseClient.createViewer).toHaveBeenCalledTimes(1));
    expect(createRevealWidgetViewer).not.toHaveBeenCalled();
  });

  function renderView(isMockMode: boolean) {
    const SdkWrapper = makeCogniteSdkWrapper(makeOfflineSdkClient());
    const ThreeDWrapper = makeThreeDWrapper({
      client: baseClient,
      sceneRepository: { listScenes: () => Promise.resolve([makeTwinScene()]) },
      modelRepository: { loadContext: () => Promise.resolve({ assets: [], mappings: [] }) },
      store: makeNavigationStore({ assetsView: AssetsView.THREE_D_WIDGET }),
    });

    return render(
      <SdkWrapper>
        <ThreeDWrapper>
          <UseWidgetThreeDViewModelContext.Provider value={{ isMockMode }}>
            <UseWidgetThreeDClientContext.Provider
              value={{
                loadWidgetEngine: () => Promise.resolve({ createRevealWidgetViewer }),
                isCoreDataModelOnly: true,
              }}
            >
              <WidgetThreeDView />
            </UseWidgetThreeDClientContext.Provider>
          </UseWidgetThreeDViewModelContext.Provider>
        </ThreeDWrapper>
      </SdkWrapper>,
    );
  }
});
