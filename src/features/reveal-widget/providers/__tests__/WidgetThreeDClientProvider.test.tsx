import { render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeCogniteSdkWrapper } from '../../../../__mocks__/CogniteSdkWrapper';
import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeThreeDClient } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { useThreeDClient } from '../../../../hooks/assets/three-d/useThreeDClient';
import { UseWidgetThreeDClientContext } from '../../hooks/useWidgetThreeDClient';
import { WidgetThreeDClientProvider } from '../WidgetThreeDClientProvider';

describe(WidgetThreeDClientProvider.name, () => {
  it('gives its children a 3D client whose viewers come from the Reveal widget', async () => {
    const baseClient = makeThreeDClient();
    const createRevealWidgetViewer = vi.fn(() => Promise.resolve(buildFakeTwinViewer()));
    const SdkWrapper = makeCogniteSdkWrapper(makeOfflineSdkClient());
    const ThreeDWrapper = makeThreeDWrapper({ client: baseClient });

    render(
      <SdkWrapper>
        <ThreeDWrapper>
          <UseWidgetThreeDClientContext.Provider
            value={{
              loadWidgetEngine: () => Promise.resolve({ createRevealWidgetViewer }),
              isCoreDataModelOnly: true,
            }}
          >
            <WidgetThreeDClientProvider>
              <ViewerProbe />
            </WidgetThreeDClientProvider>
          </UseWidgetThreeDClientContext.Provider>
        </ThreeDWrapper>
      </SdkWrapper>,
    );

    await screen.findByText('Viewer requested');
    await waitFor(() => expect(createRevealWidgetViewer).toHaveBeenCalled());
    expect(baseClient.createViewer).not.toHaveBeenCalled();
  });
});

function ViewerProbe() {
  const client = useThreeDClient();

  useEffect(() => {
    void client.createViewer(document.createElement('div'));
  }, [client]);

  return <p>Viewer requested</p>;
}
