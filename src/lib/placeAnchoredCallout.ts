import { CALLOUT_LAYOUT } from '../constants/threeD';
import { CalloutPlacement } from '../enums/calloutPlacement';

import { layoutCallout, type Point, type Size, type ViewerInsets } from './calloutLayout';

const CARD_SELECTOR = '[data-callout-card]';
const LEADER_SELECTOR = '[data-callout-leader]';
const LEADER_END_X = 'x2';
const LEADER_END_Y = 'y2';
const MAX_HEIGHT_PROPERTY = '--callout-max-height';
const WORKSPACE_SELECTOR = '[data-viewer-workspace]';
const LEFT_PANEL_SELECTOR = '[data-viewer-inset="left"]';
const RIGHT_PANEL_SELECTOR = '[data-viewer-inset="right"]';
const NO_INSETS: ViewerInsets = { left: 0, right: 0 };

export const readViewerInsets = (viewer: HTMLElement): ViewerInsets => {
  const workspace = viewer.closest(WORKSPACE_SELECTOR);

  if (!workspace) {
    return NO_INSETS;
  }

  const bounds = viewer.getBoundingClientRect();
  const left = workspace.querySelector(LEFT_PANEL_SELECTOR)?.getBoundingClientRect();
  const right = workspace.querySelector(RIGHT_PANEL_SELECTOR)?.getBoundingClientRect();

  const overlaps = (panel: DOMRect | undefined) =>
    panel !== undefined && panel.top < bounds.bottom && panel.bottom > bounds.top;

  return {
    left: overlaps(left) && left ? Math.max(0, left.right - bounds.left) : 0,
    right: overlaps(right) && right ? Math.max(0, bounds.right - right.left) : 0,
  };
};

const isCalloutPlacement = (value: unknown): value is CalloutPlacement =>
  Object.values<unknown>(CalloutPlacement).includes(value);

export const placeAnchoredCallout = (
  element: HTMLElement,
  anchor: Point,
  viewport: Size,
  insets: ViewerInsets = NO_INSETS,
): void => {
  element.style.transform = `translate(${anchor.x}px, ${anchor.y}px)`;
  const card = element.querySelector<HTMLElement>(CARD_SELECTOR);

  if (!card) {
    return;
  }

  const roomHeight = Math.max(
    0,
    viewport.height - CALLOUT_LAYOUT.TOP_INSET - CALLOUT_LAYOUT.BOTTOM_INSET,
  );

  card.style.setProperty(MAX_HEIGHT_PROPERTY, `${roomHeight}px`);
  const previous = element.dataset.calloutPlacement;

  const layout = layoutCallout(
    anchor,
    { width: card.offsetWidth, height: card.offsetHeight },
    viewport,
    isCalloutPlacement(previous) ? previous : undefined,
    insets,
  );

  element.dataset.calloutPlacement = layout.placement;
  card.style.transform = `translate(${layout.card.x}px, ${layout.card.y}px)`;
  const leader = element.querySelector(LEADER_SELECTOR);

  leader?.setAttribute(LEADER_END_X, String(layout.leaderEnd.x));
  leader?.setAttribute(LEADER_END_Y, String(layout.leaderEnd.y));
};
