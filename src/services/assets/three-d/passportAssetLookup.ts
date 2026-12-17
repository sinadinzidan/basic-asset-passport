import { MODEL } from '../../../config/model';
import { SINGLE_ROW_LIMIT } from '../../../constants/cdfApi';
import { compactTag } from '../../../lib/compactTag';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import type { PassportAssetReference } from '../../../types/passportAsset';
import { createAssetService, type AssetService } from '../asset';
import { matchNode, toAssetReference } from '../assetFilter';
import { findAssetPassportView, isNodeInstance, toViewReference } from '../viewHelpers';

export interface PassportAssetLookupService {
  findPassportAsset(reference: PassportAssetReference): Promise<AssetIdentifier | null>;
}

class CdfPassportAssetLookupService implements PassportAssetLookupService {
  constructor(
    private readonly client: AssetContextType,
    private readonly assetService: Pick<AssetService, 'searchAssets'>,
  ) {}

  findPassportAsset = async (
    reference: PassportAssetReference,
  ): Promise<AssetIdentifier | null> => {
    const sameInstance = await this.findSameInstance(reference);

    if (sameInstance) return sameInstance;

    const name = reference.name.trim();

    if (name === '') return null;

    const page = await this.assetService.searchAssets(name);

    const wanted = [reference.name, reference.externalId, ...reference.tags]
      .map(compactTag)
      .filter((candidate) => candidate !== '');

    const match = page.items.find((item) =>
      [item.name ?? '', item.externalId]
        .map(compactTag)
        .some((candidate) => wanted.includes(candidate)),
    );

    return match ? toAssetReference(match) : null;
  };

  private async findSameInstance(
    assetIdentifier: AssetIdentifier,
  ): Promise<AssetIdentifier | null> {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);
    const viewReference = toViewReference(assetView);

    const response = await this.client.instances.query({
      with: {
        asset: {
          nodes: {
            filter: {
              and: [...matchNode(assetIdentifier), { hasData: [viewReference] }],
            },
          },
          limit: SINGLE_ROW_LIMIT,
        },
      },
      select: {
        asset: { sources: [{ source: viewReference, properties: [MODEL.properties.asset.name] }] },
      },
    });

    const node = (response.items.asset ?? []).find(isNodeInstance);

    return node ? toAssetReference(node) : null;
  }
}

export function createPassportAssetLookupService(
  client: AssetContextType,
): PassportAssetLookupService {
  return new CdfPassportAssetLookupService(client, createAssetService(client));
}
