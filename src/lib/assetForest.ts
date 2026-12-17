import type { AssetBranchItem, AssetIdentifier, AssetListItem } from '../types/asset';

import { compareNames } from './compareNames';
import { getInstanceKey } from './instanceKey';

type AssetForest = {
  roots: AssetListItem[];
  childrenOf: (asset: AssetIdentifier) => AssetListItem[];
};

const NO_CHILDREN: AssetListItem[] = [];

const sortKey = (asset: AssetListItem): string => asset.name ?? asset.externalId;

const byName = (first: AssetListItem, second: AssetListItem): number =>
  compareNames(sortKey(first), sortKey(second));

const toListItem = ({ parent: _parent, ...asset }: AssetBranchItem): AssetListItem => asset;

export function buildAssetForest(items: AssetBranchItem[]): AssetForest {
  const keys = new Set(items.map(getInstanceKey));
  const childKeys = new Map<string, AssetBranchItem[]>();
  const roots: AssetBranchItem[] = [];

  items.forEach((item) => {
    const parentKey = item.parent ? getInstanceKey(item.parent) : undefined;

    if (parentKey === undefined || !keys.has(parentKey)) {
      roots.push(item);

      return;
    }

    childKeys.set(parentKey, [...(childKeys.get(parentKey) ?? []), item]);
  });

  const withCount = (item: AssetBranchItem): AssetListItem => ({
    ...toListItem(item),
    childCount: childKeys.get(getInstanceKey(item))?.length ?? 0,
  });

  const children = new Map(
    [...childKeys].map(([key, list]) => [key, list.map(withCount).sort(byName)]),
  );

  return {
    roots: roots.map(withCount).sort(byName),
    childrenOf: (asset) => children.get(getInstanceKey(asset)) ?? NO_CHILDREN,
  };
}

export function searchAssetBranches(items: AssetBranchItem[], text: string): AssetListItem[] {
  const wanted = text.trim().toLocaleLowerCase();

  return items
    .filter((item) =>
      [item.name, item.externalId, item.plantName].some((value) =>
        value?.toLocaleLowerCase().includes(wanted),
      ),
    )
    .map(toListItem)
    .sort(byName);
}
