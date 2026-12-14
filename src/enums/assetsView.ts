export enum AssetsView {
  THREE_D = 'THREE_D',
  LIST = 'LIST',
}

export const ASSETS_VIEW_LABELS: Record<AssetsView, string> = {
  [AssetsView.THREE_D]: '3D',
  [AssetsView.LIST]: 'List',
};

export const DEFAULT_ASSETS_VIEW = AssetsView.THREE_D;

export function isAssetsView(value: unknown): value is AssetsView {
  return value === AssetsView.THREE_D || value === AssetsView.LIST;
}
