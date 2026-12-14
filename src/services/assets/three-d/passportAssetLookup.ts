import { MODEL } from '../../../config/model';
import { compactTag } from '../../../lib/twin/twinRules';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import type { PassportAssetReference } from '../../../types/passportAsset';
import { createAssetService, type AssetService } from '../asset';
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

    return match ? { space: match.space, externalId: match.externalId } : null;
  };

  private async findSameInstance({
    space,
    externalId,
  }: AssetIdentifier): Promise<AssetIdentifier | null> {
    const assetView = await findAssetPassportView(this.client, MODEL.views.asset);
    const viewReference = toViewReference(assetView);

    const response = await this.client.instances.query({
      with: {
        asset: {
          nodes: {
            filter: {
              and: [
                { equals: { property: ['node', 'space'], value: space } },
                { equals: { property: ['node', 'externalId'], value: externalId } },
                { hasData: [viewReference] },
              ],
            },
          },
          limit: 1,
        },
      },
      select: {
        asset: { sources: [{ source: viewReference, properties: [MODEL.properties.asset.name] }] },
      },
    });

    const node = (response.items.asset ?? []).find(isNodeInstance);

    return node ? { space: node.space, externalId: node.externalId } : null;
  }
}

export function createPassportAssetLookupService(
  client: AssetContextType,
): PassportAssetLookupService {
  return new CdfPassportAssetLookupService(client, createAssetService(client));
}
