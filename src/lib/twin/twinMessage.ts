import { formatCount } from '../formatCount';

type AssetSearchCount = {
  shownCount: number;
  matchCount: number;
  assetCount: number;
  hasSearch: boolean;
  qualifier: string;
};

const formatAssetCount = (assetCount: number, qualifier: string): string =>
  `${formatCount(assetCount)} ${qualifier} ${assetCount === 1 ? 'asset' : 'assets'}`;

const formatMatchCount = (shownCount: number, totalCount: number): string =>
  shownCount < totalCount
    ? `${formatCount(shownCount)} of ${formatCount(totalCount)} matches`
    : `${formatCount(totalCount)} ${totalCount === 1 ? 'match' : 'matches'}`;

export const formatMoreFieldsMessage = (count: number): string =>
  `+${formatCount(count)} more ${count === 1 ? 'field' : 'fields'}`;

export const formatAssetSearchMessage = ({
  shownCount,
  matchCount,
  assetCount,
  hasSearch,
  qualifier,
}: AssetSearchCount): string => {
  const assets = formatAssetCount(assetCount, qualifier);

  if (hasSearch) {
    return `${formatMatchCount(shownCount, matchCount)} · ${assets}`;
  }

  return shownCount < assetCount ? `First ${formatCount(shownCount)} of ${assets}` : assets;
};

export const formatMappedPartsMessage = (count: number): string =>
  `${formatCount(count)} mapped ${count === 1 ? 'part' : 'parts'}`;

export const formatSceneSummaryMessage = (modelCount: number, assetCount: number): string =>
  `${formatCount(modelCount)} ${modelCount === 1 ? 'model' : 'models'} · ${formatCount(assetCount)} ${assetCount === 1 ? 'asset' : 'assets'}`;

export const formatNotInSceneMessage = (assetName: string): string =>
  `${assetName} is not contextualized in the open 3D scene.`;
