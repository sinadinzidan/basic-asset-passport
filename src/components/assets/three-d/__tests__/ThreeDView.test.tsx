import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeLimitedList } from '../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import {
  makeThreeDClient,
  makeTwinScene,
  makeTwinSceneModel,
  PLATFORM_MODEL,
} from '../../../../__mocks__/threeD';
import { makeThreeDWrapper, type ThreeDTestOptions } from '../../../../__mocks__/ThreeDTestWrapper';
import { AssetsView } from '../../../../enums/assetsView';
import type { AssetDetailsService } from '../../../../services/assets/assetDetails';
import type { SceneRepository } from '../../../../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../../../../services/assets/three-d/threeDModelRepository';
import type { NavigationStore } from '../../../../types/navigation';
import type { TwinViewerPort } from '../../../../types/twinViewer';
import { ThreeDView } from '../ThreeDView';

describe(ThreeDView.name, () => {
  let viewer: TwinViewerPort;
  let sceneRepository: SceneRepository;
  let modelRepository: ThreeDModelRepository;
  let assetDetailsService: AssetDetailsService;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    viewer = buildFakeTwinViewer();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([SCENE])) };
    modelRepository = {
      loadContext: vi.fn(() =>
        Promise.resolve({
          assets: [
            {
              assetKey: 'space:P-201A',
              name: 'P-201A',
              description: 'Export pump A',
              metadata: [],
              nodeId: 61,
              treeIndex: 110,
              subtreeSize: 10,
              mappedNodeCount: 1,
            },
          ],
          mappings: [{ assetKey: 'space:P-201A', nodeId: 61, treeIndex: 110, subtreeSize: 10 }],
        }),
      ),
      getNode: vi.fn(() => Promise.reject(new Error('not needed'))),
    };
    assetDetailsService = {
      getAssetDetails: vi.fn(() =>
        Promise.resolve(makeInstanceDetails({ externalId: 'P-201A', properties: [] })),
      ),
    };
    store = makeNavigationStore({ assetsView: AssetsView.THREE_D });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the scenes, the scene summary and the assets of the open scene', async () => {
    renderView();

    expect(await screen.findByRole('button', { name: /P-201A/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Scene' })).toHaveTextContent('Offshore platform');
    expect(screen.getByText('1 model · 1 asset')).toBeInTheDocument();
  });

  it('has the asset register header with the 3D and List switch, and 3D chosen', async () => {
    renderView();

    expect(await screen.findByRole('heading', { name: 'Asset register' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'List' })).toHaveAttribute('aria-selected', 'false');
  });

  it('puts the asset list on the side of the viewer', async () => {
    renderView();

    const list = await screen.findByRole('region', { name: 'Find an asset or tag' });
    const toolbar = await screen.findByRole('toolbar', { name: '3D view tools' });

    expect(list.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens the asset page from See more details, keeping the pick for the way back', async () => {
    const passport = { space: 'reg', externalId: 'P-201A' };

    renderView({ findPassportAsset: vi.fn(() => Promise.resolve(passport)) });

    await userEvent.click(await screen.findByRole('button', { name: /P-201A/ }));

    const button = await screen.findByRole('button', { name: 'See more details' });

    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);

    const { navigationState } = store.getState();

    expect(navigationState.selectedAsset).toEqual(passport);
    expect(navigationState).toMatchObject({ twinRevisionId: 111, twinNodeId: 61 });
  });

  it('shows the viewer tools once the scene is ready', async () => {
    renderView();

    expect(await screen.findByRole('toolbar', { name: '3D view tools' })).toBeInTheDocument();
  });

  it('pins the callout of an asset picked from the list and closes it again', async () => {
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: /P-201A/ }));

    const callout = await screen.findByRole('group', { name: 'CDF asset P-201A' });

    expect(store.getState().navigationState.twinNodeId).toBe(61);

    await userEvent.click(within(callout).getByRole('button', { name: 'Close' }));

    expect(store.getState().navigationState.twinNodeId).toBeUndefined();
  });

  it('closes the trend chart with Escape and keeps the pick', async () => {
    renderView(
      { findPassportAsset: vi.fn(() => Promise.resolve({ space: 'reg', externalId: 'P-201A' })) },
      {
        listAssetTimeseries: vi.fn(() =>
          Promise.resolve(
            makeLimitedList([
              makeInstanceDetails({
                space: 'ts',
                externalId: 'PI.1',
                properties: [
                  { identifier: 'name', label: 'Name', value: 'Discharge pressure' },
                  { identifier: 'type', label: 'Type', value: 'numeric' },
                ],
              }),
            ]),
          ),
        ),
      },
    );

    await userEvent.click(await screen.findByRole('button', { name: /P-201A/ }));
    await userEvent.click(
      await screen.findByRole('button', { name: 'Open Discharge pressure in the trend chart' }),
    );
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    await waitFor(() =>
      expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart'),
    );
    expect(store.getState().navigationState.twinNodeId).toBe(61);
  });

  it('clears the pick with Escape', async () => {
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: /P-201A/ }));
    await screen.findByRole('group', { name: 'CDF asset P-201A' });
    await userEvent.click(screen.getByRole('button', { name: 'Fit the whole scene' }));
    await userEvent.keyboard('{Escape}');

    expect(store.getState().navigationState.twinNodeId).toBeUndefined();
  });

  it('says when the project has no scenes', async () => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([])) };

    renderView();

    expect(await screen.findByText('No scenes found')).toBeInTheDocument();
  });

  it('says when the scene has no model', async () => {
    sceneRepository = {
      listScenes: vi.fn(() => Promise.resolve([makeTwinScene({ models: [] })])),
    };

    renderView();

    expect(await screen.findByText('This scene has no model to show')).toBeInTheDocument();
  });

  it('shows the error of the scenes and retries', async () => {
    sceneRepository = {
      listScenes: vi
        .fn()
        .mockRejectedValueOnce(new Error('403 Forbidden'))
        .mockResolvedValue([SCENE]),
    };

    renderView();

    expect(await screen.findByText('The scenes could not be listed.')).toBeInTheDocument();
    expect(screen.getByText('Reason: 403 Forbidden')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('button', { name: /P-201A/ })).toBeInTheDocument();
  });

  it('shows the notice for an asset that is not in the scene and dismisses it', async () => {
    store = makeNavigationStore({
      assetsView: AssetsView.THREE_D,
      threeDAsset: { space: 'space', externalId: 'NOT-HERE' },
    });
    assetDetailsService = {
      getAssetDetails: vi.fn(() =>
        Promise.resolve(
          makeInstanceDetails({
            externalId: 'NOT-HERE',
            properties: [{ identifier: 'name', label: 'Name', value: 'Missing pump' }],
          }),
        ),
      ),
    };

    renderView();

    expect(
      await screen.findByText('Missing pump is not contextualized in the open 3D scene.'),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    await waitFor(() => expect(store.getState().navigationState.threeDAsset).toBeUndefined());
  });

  function renderView(
    passportAssetLookup: ThreeDTestOptions['passportAssetLookup'] = {},
    timeseriesService: ThreeDTestOptions['timeseriesService'] = {},
  ) {
    return render(<ThreeDView />, {
      wrapper: makeThreeDWrapper({
        client: makeThreeDClient(viewer),
        sceneRepository,
        modelRepository,
        assetDetailsService,
        passportAssetLookup,
        timeseriesService,
        store,
      }),
    });
  }
});

const SCENE = makeTwinScene({ models: [makeTwinSceneModel(PLATFORM_MODEL)] });
