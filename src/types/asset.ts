import type { LimitedList } from './list';
import type { PropertyDisplay } from './property';

export type AssetListItem = {
  space: string;
  externalId: string;
  name: string | null;
  description: string | null;
  plantName: string | null;
  flocStatus: string | null;
  abcIndicatorName: string | null;
  childCount?: number;
};

export type AssetIdentifier = Pick<AssetListItem, 'space' | 'externalId'>;

export type AssetBranchItem = AssetListItem & { parent: AssetIdentifier | null };

export type TimeseriesChartOptions = Record<string, string>;

export type AssetInstanceDetails = {
  space: string;
  externalId: string;
  properties: PropertyDisplay[];
};

export type AssetPage = LimitedList<AssetListItem> & {
  nextCursor: string | null;
};

export type AssetPageOptions = {
  cursor?: string;
  pageSize?: number;
  plantName?: string;
};

export type RootAssetPageOptions = AssetPageOptions & {
  treeTop?: AssetIdentifier | null;
};
