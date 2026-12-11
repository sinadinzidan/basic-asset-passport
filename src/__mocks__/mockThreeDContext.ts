import type { ThreeDContextType } from '../types/threeDContext';

import { MOCK_PROJECT } from './mockAssetContext';

export const MOCK_VIEWER_UNAVAILABLE_MESSAGE = 'The 3D viewer is not available in mock mode.';

export function makeMockThreeDContext(): ThreeDContextType {
  return {
    project: MOCK_PROJECT,
    views: { retrieve: () => Promise.resolve({ items: [] }) },
    instances: {
      list: () => Promise.resolve({ items: [] }),
      query: () => Promise.resolve({ items: {} }),
      retrieve: () => Promise.resolve({ items: [] }),
    },
    revisions3D: { retrieve3DNodes: () => Promise.resolve([]) },
    assetMappings3D: { list: () => ({ autoPagingToArray: () => Promise.resolve([]) }) },
    createViewer: () => Promise.reject(new Error(MOCK_VIEWER_UNAVAILABLE_MESSAGE)),
    frames: {
      request: (callback) => window.requestAnimationFrame(callback),
      cancel: (handle) => window.cancelAnimationFrame(handle),
    },
  };
}
