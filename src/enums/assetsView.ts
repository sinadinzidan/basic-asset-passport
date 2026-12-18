export enum AssetsView {
  LIST = 'LIST',
  THREE_D = 'THREE_D',
  THREE_D_WIDGET = 'THREE_D_WIDGET',
}

export const ASSETS_VIEW_LABELS: Record<AssetsView, string> = {
  [AssetsView.LIST]: 'List',
  [AssetsView.THREE_D]: '3D',
  [AssetsView.THREE_D_WIDGET]: '3D (Reveal widget)',
};

export const DEFAULT_ASSETS_VIEW = AssetsView.LIST;

export function isAssetsView(value: unknown): value is AssetsView {
  return Object.values(AssetsView).some((view) => view === value);
}
