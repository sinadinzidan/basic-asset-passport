import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { buildFakeTwinViewer } from '../../../../__mocks__/fakeTwinViewer';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import {
  makeThreeDClient,
  makeTwinScene,
  makeTwinSceneModel,
  PLATFORM_MODEL,
} from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import type { SceneRepository } from '../../../../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../../../../services/assets/three-d/threeDModelRepository';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { TwinViewerPort } from '../../../../types/twinViewer';
import { AssetThreeD } from '../AssetThreeD';

describe(AssetThreeD.name, () => {
  let viewer: TwinViewerPort;
  let sceneRepository: SceneRepository;
  let modelRepository: ThreeDModelRepository;

  beforeEach(() => {
    viewer = buildFakeTwinViewer();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([SCENE])) };
    modelRepository = {
      loadContext: vi.fn(() =>
        Promise.resolve({
          assets: [
            {
              assetKey: 'reg:FLOC-1',
              name: 'Export pump',
              metadata: [],
              nodeId: 61,
              treeIndex: 110,
              subtreeSize: 10,
              mappedNodeCount: 1,
            },
          ],
          mappings: [{ assetKey: 'reg:FLOC-1', nodeId: 61, treeIndex: 110, subtreeSize: 10 }],
        }),
      ),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('zooms to and highlights the asset when the tab opens', async () => {
    renderTab(ASSET);

    await waitFor(() => expect(viewer.fitToBox).toHaveBeenCalled());

    const model = await vi.mocked(viewer.loadCadModel).mock.results[0]?.value;

    await waitFor(() => expect(model.highlight).toHaveBeenCalledWith(1));
    expect(model.mapNodeIdToTreeIndex).toHaveBeenCalledWith(61);
  });

  it('names the scene and the highlighted asset above the viewer', async () => {
    renderTab(ASSET);

    expect(await screen.findByText('Export pump in Offshore platform')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Scene' })).toHaveTextContent('Offshore platform');
  });

  it('offers to zoom to the asset again from the viewer tools', async () => {
    renderTab(ASSET);

    expect(await screen.findByRole('button', { name: 'Zoom to the picked asset' })).toBeEnabled();
  });

  it('says when the asset is not in the open scene', async () => {
    renderTab(makeInstanceDetails({ space: 'reg', externalId: 'FLOC-404', properties: [] }));

    expect(
      await screen.findByText('FLOC-404 is not in Offshore platform. Pick another scene.'),
    ).toBeInTheDocument();
  });

  it('says when the project has no scenes', async () => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([])) };

    renderTab(ASSET);

    expect(await screen.findByText('No scenes found')).toBeInTheDocument();
  });

  it('shows the scenes error with a way to try again', async () => {
    sceneRepository = { listScenes: vi.fn(() => Promise.reject(new Error('Forbidden'))) };

    renderTab(ASSET);

    expect(await screen.findByRole('button', { name: /Retry/ })).toBeInTheDocument();
  });

  function renderTab(asset: AssetInstanceDetails) {
    return render(<AssetThreeD />, {
      wrapper: makeThreeDWrapper({
        client: makeThreeDClient(viewer),
        sceneRepository,
        modelRepository,
        assetDetailsService: { getAssetDetails: () => Promise.resolve(asset) },
        store: makeNavigationStore({
          selectedAsset: { space: asset.space, externalId: asset.externalId },
        }),
      }),
    });
  }
});

const SCENE = makeTwinScene({ models: [makeTwinSceneModel(PLATFORM_MODEL)] });

const ASSET = makeInstanceDetails({
  space: 'reg',
  externalId: 'FLOC-1',
  properties: [{ identifier: 'name', label: 'Name', value: 'Export pump' }],
});
