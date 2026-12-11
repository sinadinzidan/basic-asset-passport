import { formatCount } from './countBadge';

export function formatNoMatchingAssetsMessage(searchQuery: string, site: string = ''): string {
  const where = site ? ` at ${site}` : '';

  return `No asset${where} matches "${searchQuery}". Try a different name, description or plant.`;
}

export function formatNoAssetsAtSiteMessage(site: string): string {
  return `${site} has no assets. Choose another site or all sites.`;
}

export function formatEquipmentTruncatedMessage(shownCount: number): string {
  return `Showing the first ${formatCount(shownCount)} equipment, sorted by name. This asset has more.`;
}
