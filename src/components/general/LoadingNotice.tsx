import { Loader } from '@cognite/aura/components/loader';
import { Skeleton } from '@cognite/aura/components/skeleton';

import { LoadingNoticeVariant } from '../../enums/loadingNoticeVariant';
import { cn } from '../../lib/utils';

import { HudPanel } from './HudPanel';

const INLINE_LOADER_SIZE = 16;
const NOTICE_LOADER_SIZE = 20;

type LoadingNoticeProps = {
  message: string;
  label?: string;
  hint?: string;
  className?: string;
  variant?: LoadingNoticeVariant;
};

export function LoadingNotice({
  message,
  label,
  hint,
  className,
  variant = LoadingNoticeVariant.PANEL,
}: LoadingNoticeProps) {
  if (variant === LoadingNoticeVariant.INLINE) {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}
      >
        <Loader aria-hidden size={INLINE_LOADER_SIZE} />
        {message}
      </div>
    );
  }

  const content = (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'flex min-w-60 flex-col gap-3',
        variant === LoadingNoticeVariant.CARD && 'data-card p-4',
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="icon-chip size-9">
          <Loader aria-hidden size={NOTICE_LOADER_SIZE} />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-medium text-base-foreground">{message}</span>
          {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
        </div>
      </div>
      <Skeleton aria-hidden className="h-1 w-full" />
    </div>
  );

  return variant === LoadingNoticeVariant.CARD ? content : <HudPanel>{content}</HudPanel>;
}
