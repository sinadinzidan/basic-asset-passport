import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetDetailsTabCountsContext } from '../../../__mocks__/assetDetailsTabCounts';
import { makeAssetListItem, makeAssetPage, makeInstanceDetails } from '../../../__mocks__/assets';
import { makeAssetSummaryContext } from '../../../__mocks__/assetSummary';
import { makeCaseCountService } from '../../../__mocks__/cases';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeAssetDocument } from '../../../__mocks__/documents';
import { makeLimitedList } from '../../../__mocks__/lists';
import { MOCK_ASSET_INSTANCE_SPACE } from '../../../__mocks__/mockAssetData';
import { makeMockDiagramRepository } from '../../../__mocks__/mockAssetDiagrams';
import { makeMockThreeDContext } from '../../../__mocks__/mockThreeDContext';
import {
  makeMockSceneRepository,
  makeMockThreeDModelRepository,
} from '../../../__mocks__/mockThreeDRepositories';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { AssetsView } from '../../../enums/assetsView';
import { AssetTab } from '../../../enums/assetTab';
import { DiagramContext } from '../../../hooks/assets/diagrams/useDiagramContext';
import { UseAssetDocumentsContext } from '../../../hooks/assets/documents/useAssetDocuments';
import { DocumentFileClientContext } from '../../../hooks/assets/documents/useDocumentFileClient';
import { DocumentPreviewRendererContext } from '../../../hooks/assets/documents/useDocumentPreviewRenderer';
import { UsePassportAssetContext } from '../../../hooks/assets/three-d/usePassportAsset';
import { ThreeDClientContext } from '../../../hooks/assets/three-d/useThreeDClient';
import { UseTwinSceneContextContext } from '../../../hooks/assets/three-d/useTwinSceneContext';
import { UseTwinScenesContext } from '../../../hooks/assets/three-d/useTwinScenes';
import { TimeseriesClientContext } from '../../../hooks/assets/timeseries/useTimeseriesClient';
import { AssetClientContext } from '../../../hooks/assets/useAssetClient';
import { UseAssetDetailsContext } from '../../../hooks/assets/useAssetDetails';
import { UseAssetDetailsTabCountsContext } from '../../../hooks/assets/useAssetDetailsTabCounts';
import { UseAssetFeedContext } from '../../../hooks/assets/useAssetFeed';
import { UseAssetsContext, type AssetPageService } from '../../../hooks/assets/useAssets';
import { UseAssetSummaryContext } from '../../../hooks/assets/useAssetSummary';
import { UseChildAssetsContext } from '../../../hooks/assets/useChildAssets';
import { UsePlantNamesContext } from '../../../hooks/assets/usePlantNames';
import { DebounceContext, type DebounceDeps } from '../../../hooks/general/useDebouncedCallback';
import { useNavigationState } from '../../../hooks/general/useNavigationState';
import { NavigationProvider } from '../../../providers/general/NavigationProvider';
import type { AssetDetailsService } from '../../../services/assets/assetDetails';
import type { AssetDocumentService } from '../../../services/assets/documents/assetDocument';
import type { StateSyncApi } from '../../../types/host';
import { Assets } from '../Assets';

const selectedAsset = { space: 'asset-instance-space', externalId: 'FLOC-100' };
const THREE_D_VIEW = AssetsView.THREE_D;
const THREE_D_STATE = JSON.stringify({ assetsView: THREE_D_VIEW });
const ASSET_BUTTON = /^Cooling Water Pump 1(?!\d)/;
const REGISTER_PUMP = makeAssetListItem({
  space: MOCK_ASSET_INSTANCE_SPACE,
  externalId: 'FLOC-1001',
  name: 'Cooling Water Pump 1',
});

// Applies the typed search on the next tick instead of after the real pause.
const immediateDebounce: DebounceDeps = {
  setTimer: (callback) => setTimeout(callback, 0),
  clearTimer: (handle) => clearTimeout(handle),
};

describe(Assets.name, () => {
  let api: StateSyncApi;
  let assetsContext: AssetPageService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  function renderWithThreeD(initialState?: string) {
    const scenes = { createSceneRepository: () => makeMockSceneRepository() };
    const models = { createThreeDModelRepository: () => makeMockThreeDModelRepository() };
    const lookups = {
      createPassportAssetLookupService: () => ({
        findPassportAsset: () => Promise.resolve(selectedAsset),
      }),
    };

    const plantNames = {
      createAssetService: () => ({ listPlantNames: () => Promise.resolve([]) }),
    };
    const assetFeed = {
      createAssetService: () => ({
        findTreeTop: () => Promise.resolve(null),
        listRootAssets: () => Promise.resolve(makeAssetPage([REGISTER_PUMP])),
        searchAssets: assetsContext.searchAssets,
      }),
    };
    const childAssets = {
      createAssetService: () => ({ listChildAssets: () => Promise.resolve(makeAssetPage([])) }),
    };

    return render(
      <ThreeDClientContext.Provider value={makeMockThreeDContext()}>
        <TimeseriesClientContext.Provider
          value={{ project: 'p', getTrends: () => Promise.resolve([]) }}
        >
          <UseTwinScenesContext.Provider value={scenes}>
            <UseTwinSceneContextContext.Provider value={models}>
              <UsePassportAssetContext.Provider value={lookups}>
                <DiagramContext.Provider value={{ repository: makeMockDiagramRepository() }}>
                  <UsePlantNamesContext.Provider value={plantNames}>
                    <UseAssetFeedContext.Provider value={assetFeed}>
                      <UseChildAssetsContext.Provider value={childAssets}>
                        <AssetsWithState api={api} initialState={initialState} />
                      </UseChildAssetsContext.Provider>
                    </UseAssetFeedContext.Provider>
                  </UsePlantNamesContext.Provider>
                </DiagramContext.Provider>
              </UsePassportAssetContext.Provider>
            </UseTwinSceneContextContext.Provider>
          </UseTwinScenesContext.Provider>
        </TimeseriesClientContext.Provider>
      </ThreeDClientContext.Provider>,
      { wrapper },
    );
  }

  beforeEach(() => {
    const client = makeMockClient();

    assetsContext = {
      listAssets: vi.fn(() => Promise.resolve(makeAssetPage())),
      searchAssets: vi.fn(() => Promise.resolve(makeAssetPage())),
    };
    const detailsContext: AssetDetailsService = {
      getAssetDetails: vi.fn(() => Promise.resolve(makeInstanceDetails())),
    };

    api = {
      syncInternalState: vi.fn<StateSyncApi['syncInternalState']>(() => Promise.resolve(true)),
    };
    const tabCountsContext = makeAssetDetailsTabCountsContext();
    const assetSummaryContext = makeAssetSummaryContext();
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <DebounceContext.Provider value={immediateDebounce}>
        <UseAssetsContext.Provider value={{ createAssetService: () => assetsContext }}>
          <UseAssetDetailsContext.Provider
            value={{ createAssetDetailsService: () => detailsContext }}
          >
            <UseAssetDetailsTabCountsContext.Provider
              value={{
                createAssetDetailsTabCountService: () => tabCountsContext,
                createAssetCaseService: () => makeCaseCountService(),
              }}
            >
              <UseAssetSummaryContext.Provider
                value={{ createAssetSummaryService: () => assetSummaryContext }}
              >
                <QueryWrapper>
                  <AssetClientContext.Provider value={client}>
                    {children}
                  </AssetClientContext.Provider>
                </QueryWrapper>
              </UseAssetSummaryContext.Provider>
            </UseAssetDetailsTabCountsContext.Provider>
          </UseAssetDetailsContext.Provider>
        </UseAssetsContext.Provider>
      </DebounceContext.Provider>
    );
  });

  it('shows the 3D view with the asset list on the side when it is chosen', async () => {
    renderWithThreeD(THREE_D_STATE);

    expect(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByRole('combobox', { name: 'Scene' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: ASSET_BUTTON })).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Assets' })).not.toBeInTheDocument();
  });

  it('opens on the list', async () => {
    renderWithThreeD();

    expect(await screen.findByRole('tab', { name: 'List' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await screen.findByRole('table', { name: 'Assets' })).toBeInTheDocument();
  });

  it('syncs the switch to 3D and back to the host', async () => {
    renderWithThreeD();

    await userEvent.click(
      within(await screen.findByRole('tablist', { name: 'Asset view' })).getByRole('tab', {
        name: '3D',
      }),
    );

    expect(await screen.findByRole('combobox', { name: 'Scene' })).toBeInTheDocument();
    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: null,
          activeAssetTab: AssetTab.PROPERTIES,
          assetsView: THREE_D_VIEW,
        }),
      ),
    );

    await userEvent.click(screen.getByRole('tab', { name: 'List' }));

    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({ selectedAsset: null, activeAssetTab: AssetTab.PROPERTIES }),
      ),
    );
    expect(await screen.findByRole('table', { name: 'Assets' })).toBeInTheDocument();
  });

  it('restores the pick of the 3D view from the shared link', async () => {
    renderWithThreeD(
      JSON.stringify({ assetsView: THREE_D_VIEW, twinRevisionId: 1, twinNodeId: 1 }),
    );

    expect(
      await screen.findByRole('group', { name: 'CDF asset Cooling Water Pump 1' }),
    ).toBeInTheDocument();
  });

  it('opens the asset page from See more details and comes back to the 3D view with the pick', async () => {
    renderWithThreeD(
      JSON.stringify({ assetsView: THREE_D_VIEW, twinRevisionId: 1, twinNodeId: 1 }),
    );

    const seeMore = await screen.findByRole('button', { name: 'See more details' });

    await waitFor(() => expect(seeMore).toBeEnabled());
    await userEvent.click(seeMore);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cooling Water Pump' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        expect.stringContaining('"twinNodeId":1'),
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Assets' }));

    expect(
      await screen.findByRole('group', { name: 'CDF asset Cooling Water Pump 1' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('tablist', { name: 'Asset view' })).getByRole('tab', { name: '3D' }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('shows the asset table when no asset is selected and the list is chosen', async () => {
    render(<AssetsWithState api={api} initialState={JSON.stringify({})} />, {
      wrapper,
    });

    expect(await screen.findByRole('heading', { name: 'Asset register' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Breadcrumb')).not.toBeInTheDocument();
  });

  it('opens the asset restored from the shared link', async () => {
    const initialState = JSON.stringify({
      selectedAsset,
      activeAssetTab: AssetTab.PROPERTIES,
    });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Cooling Water Pump',
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Breadcrumb')).toBeInTheDocument();
  });

  it('returns to the asset table from the breadcrumb and syncs the cleared selection', async () => {
    const initialState = JSON.stringify({ selectedAsset });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });
    await screen.findByRole('heading', {
      level: 1,
      name: 'Cooling Water Pump',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Assets' }));

    expect(await screen.findByRole('heading', { name: 'Asset register' })).toBeInTheDocument();
    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: null,
          activeAssetTab: AssetTab.PROPERTIES,
        }),
      ),
    );
  });

  it('syncs a typed search to the host and searches for it', async () => {
    render(<AssetsWithState api={api} initialState={JSON.stringify({})} />, {
      wrapper,
    });

    await userEvent.type(await screen.findByRole('searchbox', { name: 'Search assets' }), 'pump');

    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: null,
          activeAssetTab: AssetTab.PROPERTIES,
          searchQuery: 'pump',
        }),
      ),
    );
    await waitFor(() => expect(assetsContext.searchAssets).toHaveBeenCalledWith('pump'));
  });

  it('restores the search from the shared link', async () => {
    const initialState = JSON.stringify({ searchQuery: 'pump' });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });

    expect(await screen.findByRole('searchbox', { name: 'Search assets' })).toHaveValue('pump');
    await waitFor(() => expect(assetsContext.searchAssets).toHaveBeenCalledWith('pump'));
  });

  it('keeps the search when an asset is opened and closed', async () => {
    const initialState = JSON.stringify({
      selectedAsset,
      searchQuery: 'pump',
    });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });
    await screen.findByRole('heading', {
      level: 1,
      name: 'Cooling Water Pump',
    });

    await userEvent.click(screen.getByRole('button', { name: 'Assets' }));

    expect(await screen.findByRole('searchbox', { name: 'Search assets' })).toHaveValue('pump');
  });

  it('pages forward and syncs the page to the host', async () => {
    vi.mocked(assetsContext.listAssets).mockResolvedValue(
      makeAssetPage([makeAssetListItem()], 'cursor-2'),
    );
    render(<AssetsWithState api={api} initialState={JSON.stringify({})} />, {
      wrapper,
    });
    const nextButton = await screen.findByRole('button', { name: 'Next page' });

    await waitFor(() => expect(nextButton).toBeEnabled());

    await userEvent.click(nextButton);

    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    expect(assetsContext.listAssets).toHaveBeenLastCalledWith('cursor-2');
    expect(api.syncInternalState).toHaveBeenLastCalledWith(
      JSON.stringify({
        selectedAsset: null,
        activeAssetTab: AssetTab.PROPERTIES,
        assetTableCursors: ['cursor-2'],
      }),
    );
  });

  it('restores the page of the asset table from the shared link', async () => {
    const initialState = JSON.stringify({
      assetTableCursors: ['cursor-2', 'cursor-3'],
    });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });

    expect(await screen.findByText('Page 3')).toBeInTheDocument();
    expect(assetsContext.listAssets).toHaveBeenCalledWith('cursor-3');
  });

  it('goes back one page from a restored page', async () => {
    const initialState = JSON.stringify({
      assetTableCursors: ['cursor-2', 'cursor-3'],
    });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });
    const previousButton = await screen.findByRole('button', {
      name: 'Previous page',
    });

    await waitFor(() => expect(previousButton).toBeEnabled());

    await userEvent.click(previousButton);

    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    expect(assetsContext.listAssets).toHaveBeenLastCalledWith('cursor-2');
  });

  it('goes back to the first page when the search changes', async () => {
    const initialState = JSON.stringify({ assetTableCursors: ['cursor-2'] });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });
    expect(await screen.findByText('Page 2')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search assets' }), 'p');

    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: null,
          activeAssetTab: AssetTab.PROPERTIES,
          searchQuery: 'p',
        }),
      ),
    );
  });

  it('returns to the first page when a restored page cannot be loaded', async () => {
    vi.mocked(assetsContext.listAssets).mockImplementation((cursor) =>
      cursor ? Promise.reject(new Error('stale cursor')) : Promise.resolve(makeAssetPage()),
    );
    const initialState = JSON.stringify({
      assetTableCursors: ['stale-cursor'],
    });

    render(<AssetsWithState api={api} initialState={initialState} />, {
      wrapper,
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Go to first page' }));

    expect(await screen.findByText('Page 1')).toBeInTheDocument();
  });

  it('lets a document preview open another asset in the asset table', async () => {
    // Arrange
    const user = userEvent.setup();
    const client = makeMockClient();
    const documentsContext: Pick<AssetDocumentService, 'listAssetDocuments'> = {
      listAssetDocuments: vi.fn(() => Promise.resolve(makeLimitedList([makeAssetDocument()]))),
    };
    const initialState = JSON.stringify({
      selectedAsset,
      activeAssetTab: AssetTab.DOCUMENTS,
    });

    function OpenOtherAssetButton() {
      const selectAsset = useNavigationState((store) => store.actions.selectAsset);

      return (
        <button
          onClick={() => selectAsset({ space: 'asset-instance-space', externalId: 'FLOC-200' })}
        >
          Go to other asset
        </button>
      );
    }
    render(
      <AssetClientContext.Provider value={client}>
        <DocumentFileClientContext.Provider
          value={{ requestUploadUrl: vi.fn(), uploadContent: vi.fn() }}
        >
          <UseAssetDocumentsContext.Provider
            value={{ now: () => Date.now(), createAssetDocumentService: () => documentsContext }}
          >
            <DocumentPreviewRendererContext.Provider value={() => <OpenOtherAssetButton />}>
              <AssetsWithState api={api} initialState={initialState} />
            </DocumentPreviewRendererContext.Provider>
          </UseAssetDocumentsContext.Provider>
        </DocumentFileClientContext.Provider>
      </AssetClientContext.Provider>,
      { wrapper },
    );

    // Act
    await user.click(await screen.findByRole('button', { name: 'View Pump manual.pdf' }));
    await user.click(await screen.findByRole('button', { name: 'Go to other asset' }));

    // Assert
    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: { space: 'asset-instance-space', externalId: 'FLOC-200' },
          activeAssetTab: AssetTab.PROPERTIES,
        }),
      ),
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

function AssetsWithState({
  api,
  initialState,
}: {
  api: StateSyncApi | null;
  initialState?: string;
}) {
  return (
    <NavigationProvider api={api} initialState={initialState}>
      <Assets />
    </NavigationProvider>
  );
}
