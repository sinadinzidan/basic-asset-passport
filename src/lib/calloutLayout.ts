import { HALF } from '../constants/number';
import { CALLOUT_LAYOUT, NO_VIEWER_INSETS } from '../constants/threeD';
import { CalloutPlacement } from '../enums/calloutPlacement';
import type { ScreenPoint, ScreenSize, ViewerInsets } from '../types/twinViewer';

type CalloutLayout = { card: ScreenPoint; leaderEnd: ScreenPoint; placement: CalloutPlacement };

type CalloutLayoutOptions = {
  anchor: ScreenPoint;
  card: ScreenSize;
  viewport: ScreenSize;
  previous?: CalloutPlacement;
  insets?: ViewerInsets;
};

const PLACEMENT_ORDER = [
  CalloutPlacement.ABOVE,
  CalloutPlacement.BELOW,
  CalloutPlacement.RIGHT,
  CalloutPlacement.LEFT,
] as const;

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(Math.max(value, minimum), Math.max(minimum, maximum));

const covers = (corner: ScreenPoint, size: ScreenSize, point: ScreenPoint): boolean =>
  point.x >= corner.x &&
  point.x <= corner.x + size.width &&
  point.y >= corner.y &&
  point.y <= corner.y + size.height;

export const layoutCallout = ({
  anchor,
  card,
  viewport,
  previous,
  insets = NO_VIEWER_INSETS,
}: CalloutLayoutOptions): CalloutLayout => {
  const { EDGE_MARGIN, TOP_INSET, BOTTOM_INSET, STEM_LENGTH } = CALLOUT_LAYOUT;
  const minimumLeft = EDGE_MARGIN + insets.left;
  const maximumLeft = viewport.width - card.width - EDGE_MARGIN - insets.right;
  const minimumTop = TOP_INSET;
  const maximumTop = viewport.height - card.height - BOTTOM_INSET;
  const centeredLeft = clamp(anchor.x - card.width * HALF, minimumLeft, maximumLeft);
  const centeredTop = clamp(anchor.y - card.height * HALF, minimumTop, maximumTop);

  const ideal: Record<(typeof PLACEMENT_ORDER)[number], ScreenPoint> = {
    [CalloutPlacement.ABOVE]: { x: centeredLeft, y: anchor.y - STEM_LENGTH - card.height },
    [CalloutPlacement.BELOW]: { x: centeredLeft, y: anchor.y + STEM_LENGTH },
    [CalloutPlacement.RIGHT]: { x: anchor.x + STEM_LENGTH, y: centeredTop },
    [CalloutPlacement.LEFT]: { x: anchor.x - STEM_LENGTH - card.width, y: centeredTop },
  };

  const fits = (corner: ScreenPoint) =>
    corner.x >= minimumLeft &&
    corner.x <= maximumLeft &&
    corner.y >= minimumTop &&
    corner.y <= maximumTop;

  const clampCorner = (corner: ScreenPoint): ScreenPoint => ({
    x: clamp(corner.x, minimumLeft, maximumLeft),
    y: clamp(corner.y, minimumTop, maximumTop),
  });

  const order = PLACEMENT_ORDER.filter((placement) => placement === previous).concat(
    PLACEMENT_ORDER.filter((placement) => placement !== previous),
  );

  const chosen =
    order.find((placement) => fits(ideal[placement])) ??
    order.find((placement) => !covers(clampCorner(ideal[placement]), card, anchor)) ??
    CalloutPlacement.ABOVE;

  const corner = clampCorner(ideal[chosen]);

  const nearest = {
    x: clamp(anchor.x, corner.x, corner.x + card.width),
    y: clamp(anchor.y, corner.y, corner.y + card.height),
  };

  return {
    card: { x: corner.x - anchor.x, y: corner.y - anchor.y },
    leaderEnd: { x: nearest.x - anchor.x, y: nearest.y - anchor.y },
    placement: chosen,
  };
};
