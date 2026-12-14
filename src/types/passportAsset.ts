import type { AssetIdentifier } from './asset';

export type PassportAssetReference = AssetIdentifier & {
  name: string;
  tags: string[];
};
