import { IconClipboardList } from '@tabler/icons-react';

import type { CaseListItem } from '../../../types/caseListItem';
import { StatusPill } from '../../general';

type AssetCaseItemProps = {
  item: CaseListItem;
};

const VALUE_CLASS = 'mt-1 min-w-0 break-words text-sm font-medium text-base-foreground';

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
        <div className="property-cell">
          <dt className="property-label">Assigned to</dt>
          <dd className={VALUE_CLASS}>{item.assignee}</dd>
        </div>
        <div className="property-cell">
          <dt className="property-label">Time range</dt>
          <dd className={VALUE_CLASS}>{item.rangeLabel}</dd>
        </div>
        <div className="property-cell col-span-full">
          <dt className="property-label">Time series</dt>
          <dd className={VALUE_CLASS}>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {item.seriesNames.map((name, index) => (
                <li key={`${name}-${index}`}>{name}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
      {item.description ? (
        <p className="whitespace-pre-wrap break-words border-t border-default p-4">
          {item.description}
        </p>
      ) : null}
    </article>
  );
}
