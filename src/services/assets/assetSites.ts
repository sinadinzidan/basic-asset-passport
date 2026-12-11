import { MODEL } from '../../config/model';
import { ASSET_SITE_GROUP_LIMIT } from '../../constants/assets';
import { COUNT_PROPERTY, INSTANCE_TYPE_NODE } from '../../constants/cdfApi';
import type { AssetContextType } from '../../types/assetContext';

import { findAssetPassportView, toViewReference } from './viewHelpers';

export interface AssetSiteService {
  listSites(): Promise<string[]>;
}

class CdfAssetSiteService implements AssetSiteService {
  constructor(private readonly client: AssetContextType) {}

  listSites = async (): Promise<string[]> => {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);

    const response = await this.client.instances.aggregate({
      view: toViewReference(assetView),
      instanceType: INSTANCE_TYPE_NODE,
      groupBy: [MODEL.properties.asset.plantName],
      aggregates: [{ count: { property: COUNT_PROPERTY } }],
      limit: ASSET_SITE_GROUP_LIMIT,
    });

    const names = response.items.flatMap((item) => {
      const name = item.group?.[MODEL.properties.asset.plantName];

      return typeof name === 'string' && name.trim() !== '' ? [name.trim()] : [];
    });

    return [...new Set(names)].sort((first, second) => first.localeCompare(second));
  };
}

export function createAssetSiteService(client: AssetContextType): AssetSiteService {
  return new CdfAssetSiteService(client);
}
