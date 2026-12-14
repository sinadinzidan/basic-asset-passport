import type { ReactNode } from 'react';

type CalloutAnchorProps = {
  children: ReactNode;
};

export function CalloutAnchor({ children }: CalloutAnchorProps) {
  return (
    <>
      <svg aria-hidden className="absolute left-0 top-0 overflow-visible" width="1" height="1">
        <line
          data-callout-leader
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          className="callout-leader"
          strokeWidth="1.5"
          strokeDasharray="6 3"
        />
      </svg>
      <span aria-hidden data-callout-pin className="hud-pin absolute left-0 top-0" />
      <div data-callout-card className="absolute left-0 top-0">
        {children}
      </div>
    </>
  );
}
