import { Tooltip, TooltipContent, TooltipTrigger } from '@cognite/aura/components/tooltip';
import { useId, type ReactNode } from 'react';

import { cn } from '../../lib/utils';

type ActionHintProps = {
  hint: string | undefined;
  className?: string;
  children: (hintId: string | undefined) => ReactNode;
};

export function ActionHint({ hint, className, children }: ActionHintProps) {
  const hintId = useId();

  return (
    <Tooltip disabled={hint === undefined}>
      <TooltipTrigger
        render={
          <span className={cn('inline-flex [&_button:disabled]:pointer-events-none', className)} />
        }
      >
        {children(hint === undefined ? undefined : hintId)}
        {hint === undefined ? null : (
          <span id={hintId} className="sr-only">
            {hint}
          </span>
        )}
      </TooltipTrigger>
      {hint === undefined ? null : <TooltipContent>{hint}</TooltipContent>}
    </Tooltip>
  );
}
