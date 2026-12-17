import {
  EmptyState,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from '@cognite/aura/components/empty-state';

import { cn } from '../../lib/utils';

type EmptyStateMessageProps = {
  title: string;
  description?: string;
  isCompact?: boolean;
  className?: string;
};

export function EmptyStateMessage({
  title,
  description,
  isCompact = false,
  className,
}: EmptyStateMessageProps) {
  if (isCompact) {
    return <p className={cn('text-sm text-muted-foreground', className)}>{title}</p>;
  }

  return (
    <EmptyState
      className={cn(
        "data-card w-full max-w-none py-12 [&_[data-slot='empty-state-icon']]:text-brand-strong",
        className,
      )}
      type="no-results"
    >
      <EmptyStateIcon />
      <EmptyStateTitle className="w-full max-w-none">{title}</EmptyStateTitle>
      {description ? (
        <EmptyStateDescription className="w-full max-w-none">{description}</EmptyStateDescription>
      ) : null}
    </EmptyState>
  );
}
