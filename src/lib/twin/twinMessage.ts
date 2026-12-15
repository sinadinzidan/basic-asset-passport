import {
  READING_AGE_DAYS_UNIT,
  READING_AGE_HOURS_UNIT,
  READING_AGE_MINUTES_UNIT,
  READING_JUST_NOW,
} from '../../constants/threeD';
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from '../../constants/time';
import { formatCount } from '../countBadge';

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

export const formatAssetInSceneMessage = (assetName: string, sceneName: string): string =>
  `${assetName} in ${sceneName}`;

export const formatAssetNotInSceneMessage = (assetName: string, sceneName: string): string =>
  `${assetName} is not in ${sceneName}. Pick another scene.`;

export const formatOpenChartLabel = (seriesName: string): string =>
  `Open ${seriesName} in the trend chart`;

export const formatReadingAgeMessage = (timestamp: number, now: number): string => {
  const age = Math.max(0, now - timestamp);

  if (age < MS_PER_MINUTE) return READING_JUST_NOW;

  if (age < MS_PER_HOUR)
    return `${Math.floor(age / MS_PER_MINUTE)} ${READING_AGE_MINUTES_UNIT} ago`;

  if (age < MS_PER_DAY) return `${Math.floor(age / MS_PER_HOUR)} ${READING_AGE_HOURS_UNIT} ago`;

  return `${Math.floor(age / MS_PER_DAY)} ${READING_AGE_DAYS_UNIT} ago`;
};
