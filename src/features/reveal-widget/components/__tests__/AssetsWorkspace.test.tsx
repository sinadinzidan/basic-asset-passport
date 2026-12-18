import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeCogniteSdkWrapper } from '../../../../__mocks__/CogniteSdkWrapper';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDClient } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { AssetsWorkspace } from '../../../../components/assets/AssetsWorkspace';
import { AssetsView } from '../../../../enums/assetsView';
import type { ThreeDContextType } from '../../../../types/threeDContext';
import { WIDGET_ENGINE_LOADING_MESSAGE } from '../../constants/revealWidget';

describe(AssetsWorkspace.name, () => {
  let client: ThreeDContextType;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    client = makeThreeDClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('offers the Reveal widget as its own view in the header switch', async () => {
    renderWorkspace(AssetsView.LIST);

    expect(await screen.findByRole('tab', { name: '3D (Reveal widget)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '3D' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'List' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps the current viewer on the 3D view', async () => {
    renderWorkspace(AssetsView.THREE_D);

    expect(await screen.findByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '3D (Reveal widget)' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(screen.queryByText(WIDGET_ENGINE_LOADING_MESSAGE)).not.toBeInTheDocument();
  });

  it('shows the Reveal widget view when it is chosen', async () => {
    renderWorkspace(AssetsView.THREE_D_WIDGET);

    expect(
      await screen.findByRole('tab', { name: '3D (Reveal widget)' }, LAZY_LOAD),
    ).toHaveAttribute('aria-selected', 'true');
  });

  function renderWorkspace(assetsView: AssetsView): void {
    const SdkWrapper = makeCogniteSdkWrapper(makeOfflineSdkClient());
    const ThreeDWrapper = makeThreeDWrapper({
      client,
      store: makeNavigationStore({ assetsView }),
    });

    render(
      <SdkWrapper>
        <ThreeDWrapper>
          <AssetsWorkspace />
        </ThreeDWrapper>
      </SdkWrapper>,
    );
  }
});

const LAZY_LOAD = { timeout: 5000 };
