import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeCogniteSdkWrapper } from '../../../../__mocks__/CogniteSdkWrapper';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDClient } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { AssetsView } from '../../../../enums/assetsView';
import { RevealWidgetThreeDView } from '../RevealWidgetThreeDView';

describe(RevealWidgetThreeDView.name, () => {
  it('loads the Reveal widget view on demand', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    const SdkWrapper = makeCogniteSdkWrapper(makeOfflineSdkClient());
    const ThreeDWrapper = makeThreeDWrapper({
      client: makeThreeDClient(),
      store: makeNavigationStore({ assetsView: AssetsView.THREE_D_WIDGET }),
    });

    render(
      <SdkWrapper>
        <ThreeDWrapper>
          <RevealWidgetThreeDView />
        </ThreeDWrapper>
      </SdkWrapper>,
    );

    expect(
      await screen.findByRole('heading', { name: 'Asset register' }, LAZY_LOAD),
    ).toBeInTheDocument();
  });
});

const LAZY_LOAD = { timeout: 5000 };
