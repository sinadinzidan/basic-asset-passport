import type { TwinSceneAsset } from '../../types/scene';

export function pickLargestSceneAsset(assets: TwinSceneAsset[]): TwinSceneAsset | undefined {
  return assets.reduce<TwinSceneAsset | undefined>(
    (largest, asset) => (!largest || asset.subtreeSize > largest.subtreeSize ? asset : largest),
    undefined,
  );
}
