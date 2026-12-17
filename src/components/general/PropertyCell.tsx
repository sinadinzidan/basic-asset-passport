import type { ReactNode } from 'react';

import { cn } from '../../lib/utils';

type PropertyCellProps = {
  label: string;
  children: ReactNode;
  isFullWidth?: boolean;
};

export function PropertyCell({ label, children, isFullWidth = false }: PropertyCellProps) {
  return (
    <div className={cn('property-cell', isFullWidth && 'col-span-full')}>
      <dt className="property-label break-words">{label}</dt>
      <dd className="mt-1 min-w-0 break-words whitespace-pre-wrap text-sm font-medium text-base-foreground">
        {children}
      </dd>
    </div>
  );
}
