import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentType, ReactNode } from 'react';
import type { StoreApi } from 'zustand';

import { DiagramContext } from '../hooks/assets/diagrams/useDiagramContext';
import { UsePassportAssetContext } from '../hooks/assets/three-d/usePassportAsset';
import {
  UseSceneCriticalityPinsContext,
  type SceneCriticalityService,
} from '../hooks/assets/three-d/useSceneCriticalityPins';
import { ThreeDClientContext } from '../hooks/assets/three-d/useThreeDClient';
import { UseTwinSceneContextContext } from '../hooks/assets/three-d/useTwinSceneContext';
import { UseTwinScenesContext } from '../hooks/assets/three-d/useTwinScenes';
import { UseAssetTimeseriesContext } from '../hooks/assets/timeseries/useAssetTimeseries';
import { TimeseriesClientContext } from '../hooks/assets/timeseries/useTimeseriesClient';
import { UseTimeseriesTrendsContext } from '../hooks/assets/timeseries/useTimeseriesTrends';
import { AssetClientContext } from '../hooks/assets/useAssetClient';
import { UseAssetDetailsContext } from '../hooks/assets/useAssetDetails';
import { UseAssetFeedContext, type AssetFeedService } from '../hooks/assets/useAssetFeed';
import { UseChildAssetsContext } from '../hooks/assets/useChildAssets';
import { UsePlantNamesContext } from '../hooks/assets/usePlantNames';
import { NavigationStoreContext } from '../hooks/general/useNavigationState';
import type { AssetDetailsService } from '../services/assets/assetDetails';
import type { AssetDiagramRepository } from '../services/assets/diagrams/assetDiagramRepository';
import type { PassportAssetLookupService } from '../services/assets/three-d/passportAssetLookup';
import type { SceneRepository } from '../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../services/assets/three-d/threeDModelRepository';
import type { AssetTimeseriesService } from '../services/assets/timeseries/assetTimeseries';
import type { NavigationStore } from '../types/navigation';
import type { ThreeDContextType } from '../types/threeDContext';
import type { TimeseriesContextType } from '../types/timeseries';

import { makeAssetPage } from './assets';
import { makeMockClient } from './cogniteClient';
import { makeLimitedList } from './lists';
import { makeNavigationStore } from './navigation';
import { makeThreeDClient, THREE_D_TEST_PROJECT } from './threeD';

const NO_PLANT_NAMES = {
  createAssetService: () => ({ listPlantNames: () => Promise.resolve([]) }),
};

export type ThreeDTestOptions = {
  client?: ThreeDContextType;
  sceneRepository?: Partial<SceneRepository>;
  modelRepository?: Partial<ThreeDModelRepository>;
  assetDetailsService?: Partial<AssetDetailsService>;
  assetFeedService?: Partial<AssetFeedService>;
  passportAssetLookup?: Partial<PassportAssetLookupService>;
  timeseriesService?: Partial<AssetTimeseriesService>;
  timeseriesClient?: TimeseriesContextType;
  diagramRepository?: Partial<AssetDiagramRepository>;
  criticalityService?: Partial<SceneCriticalityService>;
  now?: number;
  store?: StoreApi<NavigationStore>;
};

export const THREE_D_TEST_NOW = 1_800_000_000_000;

export function makeThreeDWrapper({
  client = makeThreeDClient(),
  sceneRepository = {},
  modelRepository = {},
  assetDetailsService = {},
  assetFeedService = {},
  passportAssetLookup = {},
  timeseriesService = {},
  timeseriesClient = {
    project: THREE_D_TEST_PROJECT,
    getTrends: () => Promise.resolve([]),
  },
  diagramRepository = {},
  criticalityService = {},
  now = THREE_D_TEST_NOW,
  store = makeNavigationStore(),
}: ThreeDTestOptions = {}): ComponentType<{ children: ReactNode }> {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const scenes = { createSceneRepository: () => sceneRepository as SceneRepository };
  const models = {
    createThreeDModelRepository: () => modelRepository as ThreeDModelRepository,
  };
  const details = {
    createAssetDetailsService: () => assetDetailsService as AssetDetailsService,
  };

  const assetPages = {
    createAssetService: (): AssetFeedService => ({
      findTreeTop: () => Promise.resolve(null),
      listRootAssets: () => Promise.resolve(makeAssetPage([])),
      searchAssets: () => Promise.resolve(makeAssetPage([])),
      ...assetFeedService,
    }),
  };
  const childAssets = {
    createAssetService: () => ({ listChildAssets: () => Promise.resolve(makeAssetPage([])) }),
  };

  const lookups = {
    createPassportAssetLookupService: (): PassportAssetLookupService => ({
      findPassportAsset: () => Promise.resolve(null),
      ...passportAssetLookup,
    }),
  };
  const series = {
    createAssetTimeseriesService: (): AssetTimeseriesService => ({
      listAssetTimeseries: () => Promise.resolve(makeLimitedList()),
      ...timeseriesService,
    }),
  };
  const criticality = {
    createAssetService: (): SceneCriticalityService => ({
      listHighCriticalityAssets: () => Promise.resolve([]),
      ...criticalityService,
    }),
  };
  const clock = { now: () => now };
  const diagrams = {
    repository: {
      findAssetDiagrams: () => Promise.resolve([]),
      loadDiagram: () => new Promise<never>(() => undefined),
      ...diagramRepository,
    },
  };

  return function ThreeDTestWrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetDetailsContext.Provider value={details}>
              <UseAssetFeedContext.Provider value={assetPages}>
                <UseChildAssetsContext.Provider value={childAssets}>
                  <UsePlantNamesContext.Provider value={NO_PLANT_NAMES}>
                    <UseSceneCriticalityPinsContext.Provider value={criticality}>
                      <ThreeDClientContext.Provider value={client}>
                        <UseTwinScenesContext.Provider value={scenes}>
                          <UseTwinSceneContextContext.Provider value={models}>
                            <UsePassportAssetContext.Provider value={lookups}>
                              <UseAssetTimeseriesContext.Provider value={series}>
                                <TimeseriesClientContext.Provider value={timeseriesClient}>
                                  <UseTimeseriesTrendsContext.Provider value={clock}>
                                    <DiagramContext.Provider value={diagrams}>
                                      <TooltipProvider>{children}</TooltipProvider>
                                    </DiagramContext.Provider>
                                  </UseTimeseriesTrendsContext.Provider>
                                </TimeseriesClientContext.Provider>
                              </UseAssetTimeseriesContext.Provider>
                            </UsePassportAssetContext.Provider>
                          </UseTwinSceneContextContext.Provider>
                        </UseTwinScenesContext.Provider>
                      </ThreeDClientContext.Provider>
                    </UseSceneCriticalityPinsContext.Provider>
                  </UsePlantNamesContext.Provider>
                </UseChildAssetsContext.Provider>
              </UseAssetFeedContext.Provider>
            </UseAssetDetailsContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryClientProvider>
    );
  };
}
