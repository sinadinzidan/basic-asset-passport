import { Tooltip, TooltipContent, TooltipTrigger } from '@cognite/aura/components/tooltip';
import { IconCircleCheck, IconCircleMinus, IconTool } from '@tabler/icons-react';

import { StatusTone } from '../../enums/statusTone';

const DATA_TONE_BY_TONE: Record<StatusTone, string> = {
  [StatusTone.ACTIVE]: 'active',
  [StatusTone.WARNING]: 'warning',
  [StatusTone.NEUTRAL]: 'neutral',
};

const ICON_BY_TONE = {
  [StatusTone.ACTIVE]: IconCircleCheck,
  [StatusTone.WARNING]: IconTool,
  [StatusTone.NEUTRAL]: IconCircleMinus,
} as const;

type StatusIconProps = {
  status: string | null;
  tone: StatusTone;
};

export function StatusIcon({ status, tone }: StatusIconProps) {
  const label = status?.trim();

  if (!label) return null;

  const Icon = ICON_BY_TONE[tone];

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={label}
            data-tone={DATA_TONE_BY_TONE[tone]}
            className="status-icon flex size-5 shrink-0 items-center justify-center"
          >
            <Icon aria-hidden className="size-5" />
          </span>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
