import { IconClipboardList } from '@tabler/icons-react';

import type { CaseListItem } from '../../../types/caseListItem';
import { PropertyCell, StatusPill } from '../../general';

import { CaseSeriesNames } from './CaseSeriesNames';

type AssetCaseItemProps = {
  item: CaseListItem;
};

export function AssetCaseItem({ item }: AssetCaseItemProps) {
  return (
    <article className="data-card" aria-label={item.title}>
      <header className="data-card__header">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="icon-chip size-9">
            <IconClipboardList className="size-5" />
          </span>
          <h3 className="font-display min-w-0 break-words text-lg font-semibold tracking-wide">
            {item.title}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <p className="data-card__id">{item.createdLabel}</p>
          <StatusPill status={item.statusLabel} />
        </div>
      </header>
      <dl className="property-grid">
        <PropertyCell label="Assigned to">{item.assignee}</PropertyCell>
        <PropertyCell label="Time range">{item.rangeLabel}</PropertyCell>
        <PropertyCell label="Time series" isFullWidth>
          <CaseSeriesNames series={item.series} />
        </PropertyCell>
      </dl>
      {item.description ? (
        <p className="whitespace-pre-wrap break-words border-t border-default p-4">
          {item.description}
        </p>
      ) : null}
    </article>
  );
}
