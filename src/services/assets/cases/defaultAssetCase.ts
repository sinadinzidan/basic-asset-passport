import type { AssetContextType } from '../../../types/assetContext';

import type { AssetCaseService } from './assetCase';
import { createMockAssetCaseService, createMockCaseStore } from './mockAssetCase';

const MOCK_CASE_STORE = createMockCaseStore();

export function createDefaultAssetCaseService(client: AssetContextType): AssetCaseService {
  return createMockAssetCaseService(MOCK_CASE_STORE, {
    readAuthor: () => readProfileName(client),
  });
}

export async function readProfileName(client: AssetContextType): Promise<string | null> {
  try {
    const profile = await client.profiles.me();

    return profile.displayName?.trim() || profile.email?.trim() || null;
  } catch {
    return null;
  }
}
