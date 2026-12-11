import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ComponentType, ReactNode } from 'react';
import type { StoreApi } from 'zustand';

import { ThreeDClientContext } from '../hooks/assets/three-d/useThreeDClient';
import { UseTwinNodeContext } from '../hooks/assets/three-d/useTwinNode';
import { UseTwinSceneContextContext } from '../hooks/assets/three-d/useTwinSceneContext';
import { UseTwinScenesContext } from '../hooks/assets/three-d/useTwinScenes';
import { AssetClientContext } from '../hooks/assets/useAssetClient';
import { UseAssetDetailsContext } from '../hooks/assets/useAssetDetails';
import { NavigationStoreContext } from '../hooks/general/useNavigationState';
import type { AssetDetailsService } from '../services/assets/assetDetails';
import type { SceneRepository } from '../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../services/assets/three-d/threeDModelRepository';
import type { NavigationStore } from '../types/navigation';
import type { ThreeDContextType } from '../types/threeDContext';

import { makeMockClient } from './cogniteClient';
import { makeNavigationStore } from './navigation';
import { makeThreeDClient } from './threeD';

export type ThreeDTestOptions = {
  client?: ThreeDContextType;
  sceneRepository?: Partial<SceneRepository>;
  modelRepository?: Partial<ThreeDModelRepository>;
  assetDetailsService?: Partial<AssetDetailsService>;
  store?: StoreApi<NavigationStore>;
};

export function makeThreeDWrapper({
  client = makeThreeDClient(),
  sceneRepository = {},
  modelRepository = {},
  assetDetailsService = {},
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

  return function ThreeDTestWrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <NavigationStoreContext.Provider value={store}>
          <AssetClientContext.Provider value={makeMockClient()}>
            <UseAssetDetailsContext.Provider value={details}>
              <ThreeDClientContext.Provider value={client}>
                <UseTwinScenesContext.Provider value={scenes}>
                  <UseTwinSceneContextContext.Provider value={models}>
                    <UseTwinNodeContext.Provider value={models}>
                      <TooltipProvider>{children}</TooltipProvider>
                    </UseTwinNodeContext.Provider>
                  </UseTwinSceneContextContext.Provider>
                </UseTwinScenesContext.Provider>
              </ThreeDClientContext.Provider>
            </UseAssetDetailsContext.Provider>
          </AssetClientContext.Provider>
        </NavigationStoreContext.Provider>
      </QueryClientProvider>
    );
  };
}
