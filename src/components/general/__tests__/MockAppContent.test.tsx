import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeMockAgentContext } from '../../../__mocks__/mockAgentContext';
import {
  makeMockAssetContext,
  makeMockDocumentFileContext,
} from '../../../__mocks__/mockAssetContext';
import { makeMockDiagramRepository } from '../../../__mocks__/mockAssetDiagrams';
import { makeMockThreeDContext } from '../../../__mocks__/mockThreeDContext';
import {
  makeMockSceneRepository,
  makeMockThreeDModelRepository,
} from '../../../__mocks__/mockThreeDRepositories';
import { makeMockTimeseriesContext } from '../../../__mocks__/mockTimeseriesContext';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { ASSISTANT_LABEL } from '../../../constants/agents';
import type { MockContexts } from '../../../types/mockContext';
import { MockAppContent } from '../MockAppContent';

const FIRST_ASSET_BUTTON = /^Cooling Water Pump 1(?!\d)/;

describe(MockAppContent.name, () => {
  function renderContent() {
    return render(<MockAppContent mockContexts={makeMockContexts()} />, {
      wrapper: makeQueryClientWrapper(),
    });
  }

  it('says that the data is dummy data', () => {
    renderContent();

    expect(screen.getByText(/showing dummy data/i)).toBeInTheDocument();
  });

  it('opens on the list', async () => {
    renderContent();

    expect(await screen.findByRole('tab', { name: 'List' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says plainly in the 3D view that the dummy data has no 3D model', async () => {
    renderContent();
    await userEvent.click(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    );

    expect(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('combobox', { name: 'Scene' })).toHaveTextContent(
      'Mock scene (no 3D model)',
    );
    expect(await screen.findByText('3D view unavailable')).toBeInTheDocument();
    expect(
      screen.getByText('Reason: The 3D viewer is not available in mock mode.'),
    ).toBeInTheDocument();
  });

  it('lists the top-level dummy register assets beside the viewer', async () => {
    renderContent();
    await userEvent.click(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    );

    expect(await screen.findByRole('button', { name: /^Cooling Water Pump 6/ })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Flare Knock-out Drum 25/ }),
    ).not.toBeInTheDocument();
    expect(await screen.findByText('1 model · 20 assets')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: FIRST_ASSET_BUTTON })).toBeInTheDocument();
  });

  it('shows the callout of a picked asset without a viewport and opens its asset page', async () => {
    const user = userEvent.setup();

    renderContent();
    await user.click(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    );
    await user.click(await screen.findByRole('button', { name: FIRST_ASSET_BUTTON }));

    const callout = await screen.findByRole('group', { name: 'CDF asset Cooling Water Pump 1' });
    const seeMore = await within(callout).findByRole('button', { name: 'See more details' });

    await waitFor(() => expect(seeMore).toBeEnabled());
    await user.click(seeMore);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cooling Water Pump 1' }),
    ).toBeInTheDocument();
  });

  it('shows the asset table from the dummy data, with its counts, in the list view', async () => {
    const user = userEvent.setup();

    renderContent();
    await user.click(await screen.findByRole('tab', { name: 'List' }));

    expect(await screen.findByRole('table', { name: 'Assets' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('group', { name: 'Assets' })).toHaveTextContent('25'),
    );
  });

  it('keeps the assistant, whose panel says it is not available', async () => {
    const user = userEvent.setup();

    renderContent();

    await user.click(screen.getByRole('button', { name: ASSISTANT_LABEL }));

    expect(await screen.findByText(/assistant is not available/i)).toBeInTheDocument();
  });
});

function makeMockContexts(): MockContexts {
  const assetContext = makeMockAssetContext(0);

  return {
    assetContext,
    documentFileContext: makeMockDocumentFileContext(assetContext),
    timeseriesContext: makeMockTimeseriesContext(),
    agentContext: makeMockAgentContext(),
    threeDContext: makeMockThreeDContext(),
    sceneRepository: makeMockSceneRepository(),
    threeDModelRepository: makeMockThreeDModelRepository(),
    diagramContext: { repository: makeMockDiagramRepository() },
  };
}
