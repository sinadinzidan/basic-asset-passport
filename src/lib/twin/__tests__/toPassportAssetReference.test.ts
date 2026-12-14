import { makeTwinSceneAsset } from '../../../__mocks__/threeD';
import { toPassportAssetReference } from '../toPassportAssetReference';

describe(toPassportAssetReference.name, () => {
  it('splits the asset key into the space and the external ID', () => {
    const reference = toPassportAssetReference(makeTwinSceneAsset({ assetKey: 'cdm:P-101' }));

    expect(reference).toMatchObject({ space: 'cdm', externalId: 'P-101' });
  });

  it('keeps a colon inside the external ID', () => {
    const reference = toPassportAssetReference(makeTwinSceneAsset({ assetKey: 'cdm:27:PA:001' }));

    expect(reference).toMatchObject({ space: 'cdm', externalId: '27:PA:001' });
  });

  it('carries the name and the tags of the asset', () => {
    const reference = toPassportAssetReference(
      makeTwinSceneAsset({
        name: 'Feed pump',
        metadata: [
          { key: 'Tags', value: 'P-101, P-101A' },
          { key: 'Aliases', value: 'ignored' },
        ],
      }),
    );

    expect(reference).toMatchObject({ name: 'Feed pump', tags: ['P-101', 'P-101A'] });
  });

  it('has no tags when the asset has none', () => {
    expect(toPassportAssetReference(makeTwinSceneAsset()).tags).toEqual([]);
  });
});
