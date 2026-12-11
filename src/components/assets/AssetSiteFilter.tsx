import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@cognite/aura/components/select';

import { ALL_SITES_LABEL, SITE_FILTER_LABEL, SITES_LOADING_LABEL } from '../../constants/assets';

const ALL_SITES_VALUE = '__all-sites__';

type AssetSiteFilterProps = {
  value: string;
  sites: readonly string[];
  isLoading: boolean;
  onChange: (site: string) => void;
};

export function AssetSiteFilter({ value, sites, isLoading, onChange }: AssetSiteFilterProps) {
  function handleValueChange(selected: string): void {
    onChange(selected === ALL_SITES_VALUE ? '' : selected);
  }

  const options = value && !sites.includes(value) ? [value, ...sites] : sites;

  return (
    <Select
      value={value === '' ? ALL_SITES_VALUE : value}
      onValueChange={handleValueChange}
      disabled={isLoading}
    >
      <SelectTrigger aria-label={SITE_FILTER_LABEL} className="w-full sm:w-56">
        <SelectValue placeholder={isLoading ? SITES_LOADING_LABEL : ALL_SITES_LABEL}>
          {(selected: string) => (selected === ALL_SITES_VALUE ? ALL_SITES_LABEL : selected)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_SITES_VALUE}>{ALL_SITES_LABEL}</SelectItem>
        {options.map((site) => (
          <SelectItem key={site} value={site}>
            {site}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
