export enum AssetsView {
  LIST = 'LIST',
  THREE_D = 'THREE_D',
}

export const ASSETS_VIEW_LABELS: Record<AssetsView, string> = {
  [AssetsView.LIST]: 'List',
  [AssetsView.THREE_D]: '3D',
};

export const DEFAULT_ASSETS_VIEW = AssetsView.LIST;

export function isAssetsView(value: unknown): value is AssetsView {
  return value === AssetsView.THREE_D || value === AssetsView.LIST;
}
