import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetDetailsTabCountsContext } from '../../../__mocks__/assetDetailsTabCounts';
import { makeAssetListItem, makeAssetPage, makeInstanceDetails } from '../../../__mocks__/assets';
import { makeAssetSummaryContext } from '../../../__mocks__/assetSummary';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeAssetDocument } from '../../../__mocks__/documents';
import { makeLimitedList } from '../../../__mocks__/lists';
import { makeMockThreeDContext } from '../../../__mocks__/mockThreeDContext';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { AppView } from '../../../enums/appView';
import { AssetTab } from '../../../enums/assetTab';
import { UseAssetDocumentsContext } from '../../../hooks/assets/documents/useAssetDocuments';
import { DocumentFileClientContext } from '../../../hooks/assets/documents/useDocumentFileClient';
import { DocumentPreviewRendererContext } from '../../../hooks/assets/documents/useDocumentPreviewRenderer';
import { ThreeDClientContext } from '../../../hooks/assets/three-d/useThreeDClient';
import { AssetClientContext } from '../../../hooks/assets/useAssetClient';
import { UseAssetDetailsContext } from '../../../hooks/assets/useAssetDetails';
import { UseAssetDetailsTabCountsContext } from '../../../hooks/assets/useAssetDetailsTabCounts';
import { UseAssetsContext } from '../../../hooks/assets/useAssets';
import { UseAssetSummaryContext } from '../../../hooks/assets/useAssetSummary';
import { DebounceContext, type DebounceDeps } from '../../../hooks/general/useDebouncedCallback';
import { useNavigationState } from '../../../hooks/general/useNavigationState';
import { NavigationProvider } from '../../../providers/general/NavigationProvider';
import type { AssetService } from '../../../services/assets/asset';
import type { AssetDetailsService } from '../../../services/assets/assetDetails';
import type { AssetDocumentService } from '../../../services/assets/documents/assetDocument';
import type { StateSyncApi } from '../../../types/host';
import { Assets } from '../Assets';

const selectedAsset = { space: 'asset-instance-space', externalId: 'FLOC-100' };

// Applies the typed search on the next tick instead of after the real pause.
const immediateDebounce: DebounceDeps = {
  setTimer: (callback) => setTimeout(callback, 0),
  clearTimer: (handle) => clearTimeout(handle),
};

describe(Assets.name, () => {
  let api: StateSyncApi;
  let assetsContext: AssetService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  function renderWithThreeD(initialState?: string) {
    return render(
      <ThreeDClientContext.Provider value={makeMockThreeDContext()}>
        <AssetsWithState api={api} initialState={initialState} />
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
              value={{ createAssetDetailsTabCountService: () => tabCountsContext }}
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

  it('shows the asset table when no asset is selected', async () => {
    render(<AssetsWithState api={api} />, { wrapper });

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

  it('shows the 3D view instead of the asset pages when it is the active view', async () => {
    const initialState = JSON.stringify({ activeView: AppView.THREE_D });

    renderWithThreeD(initialState);

    expect(await screen.findByRole('heading', { name: '3D view' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Asset register' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps the selected asset while the 3D view is shown and returns to it from the tabs', async () => {
    const initialState = JSON.stringify({ selectedAsset, activeView: AppView.THREE_D });

    renderWithThreeD(initialState);
    await screen.findByRole('heading', { name: '3D view' });

    await userEvent.click(screen.getByRole('tab', { name: 'Assets' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cooling Water Pump' }),
    ).toBeInTheDocument();
  });

  it('syncs a typed search to the host and searches for it', async () => {
    render(<AssetsWithState api={api} />, { wrapper });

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

  it('syncs the switch to the 3D view to the host', async () => {
    renderWithThreeD();

    await userEvent.click(await screen.findByRole('tab', { name: '3D' }));

    await waitFor(() =>
      expect(api.syncInternalState).toHaveBeenLastCalledWith(
        JSON.stringify({
          selectedAsset: null,
          activeAssetTab: AssetTab.PROPERTIES,
          activeView: AppView.THREE_D,
        }),
      ),
    );
  });

  it('pages forward and syncs the page to the host', async () => {
    vi.mocked(assetsContext.listAssets).mockResolvedValue(
      makeAssetPage([makeAssetListItem()], 'cursor-2'),
    );
    render(<AssetsWithState api={api} />, { wrapper });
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
    const initialState = JSON.stringify({ assetTableCursors: ['stale-cursor'] });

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
