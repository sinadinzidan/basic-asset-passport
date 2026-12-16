import { z } from 'zod';

import { AssetsView } from '../enums/assetsView';
import { AssetTab } from '../enums/assetTab';
import { TwinCanvas } from '../enums/twinCanvas';

import { AssetIdentifierSchema } from './asset';

export const NavigationStateSchema = z.object({
  selectedAsset: AssetIdentifierSchema.nullable().catch(null),
  activeAssetTab: z.enum(AssetTab).catch(AssetTab.PROPERTIES),
  searchQuery: z.string().trim().catch(''),
  assetTableCursors: z.array(z.string().min(1)).catch([]),
  timeseriesChart: z
    .record(z.string(), z.string())
    .refine((options) => Object.keys(options).length > 0)
    .optional()
    .catch(undefined),
  isAssistantOpen: z.literal(true).optional().catch(undefined),
  assetsView: z.enum(AssetsView).optional().catch(undefined),
  twinScene: z.string().trim().catch(''),
  twinRevisionId: z.number().int().positive().optional().catch(undefined),
  twinNodeId: z.number().int().nonnegative().optional().catch(undefined),
  twinExpandedAssets: z.array(z.string().min(1)).catch([]),
  isTwinGhost: z.literal(true).optional().catch(undefined),
  isTwinThreeDOnly: z.literal(true).optional().catch(undefined),
  twinCanvas: z.enum(TwinCanvas).optional().catch(undefined),
  twinCanvasDiagrams: z
    .array(AssetIdentifierSchema.extend({ pages: z.array(z.number().int().positive()).min(1) }))
    .catch([]),
  threeDAsset: AssetIdentifierSchema.optional().catch(undefined),
  twinDiagram: AssetIdentifierSchema.extend({ page: z.number().int().positive() })
    .optional()
    .catch(undefined),
});
