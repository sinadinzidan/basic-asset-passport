import type { PropertyDisplay } from '../../types/property';

import { PropertyCell } from './PropertyCell';

type PropertyGridProps = {
  properties: PropertyDisplay[];
  isCompact?: boolean;
};

export function PropertyGrid({ properties, isCompact = false }: PropertyGridProps) {
  return (
    <dl className={isCompact ? 'property-grid property-grid--compact' : 'property-grid'}>
      {properties.map((property) => (
        <PropertyCell key={property.identifier} label={property.label}>
          {property.value}
        </PropertyCell>
      ))}
    </dl>
  );
}
