import { readProfileAuthor } from '../../../lib/readProfileAuthor';
import type { AssetContextType } from '../../../types/assetContext';

import type { AssetCaseService } from './assetCase';
import { createMockAssetCaseService, createMockCaseStore } from './mockAssetCase';

const MOCK_CASE_STORE = createMockCaseStore();

export function createDefaultAssetCaseService(client: AssetContextType): AssetCaseService {
  return createMockAssetCaseService(MOCK_CASE_STORE, {
    readAuthor: async () => (await readProfileAuthor(client))?.name ?? null,
  });
}
