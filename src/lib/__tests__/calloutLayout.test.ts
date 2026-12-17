import { describe, expect, it } from 'vitest';

import { CALLOUT_LAYOUT } from '../../constants/threeD';
import { CalloutPlacement } from '../../enums/calloutPlacement';
import { layoutCallout } from '../calloutLayout';

const VIEWPORT = { width: 1000, height: 700 };
const CARD = { width: 300, height: 360 };
const { STEM_LENGTH, TOP_INSET } = CALLOUT_LAYOUT;

describe(layoutCallout.name, () => {
  it('centres the card right above the anchor when there is room', () => {
    const layout = layoutCallout({ anchor: { x: 500, y: 600 }, card: CARD, viewport: VIEWPORT });

    expect(layout.card).toEqual({ x: -150, y: -STEM_LENGTH - 360 });
    expect(layout.leaderEnd).toEqual({ x: 0, y: -STEM_LENGTH });
  });

  it('drops the card below the anchor when the top has no room', () => {
    const layout = layoutCallout({ anchor: { x: 500, y: 150 }, card: CARD, viewport: VIEWPORT });

    expect(layout.card).toEqual({ x: -150, y: STEM_LENGTH });
    expect(layout.leaderEnd).toEqual({ x: 0, y: STEM_LENGTH });
  });

  it('puts the card beside the anchor when neither above nor below fits', () => {
    const layout = layoutCallout({ anchor: { x: 400, y: 350 }, card: CARD, viewport: VIEWPORT });

    expect(layout.card.x).toBe(STEM_LENGTH);
    expect(layout.leaderEnd).toEqual({ x: STEM_LENGTH, y: 0 });
  });

  it('keeps the card inside the viewport near an edge while the leader still reaches the anchor', () => {
    const anchor = { x: 20, y: 600 };
    const layout = layoutCallout({ anchor, card: CARD, viewport: VIEWPORT });

    expect(anchor.x + layout.card.x).toBeGreaterThanOrEqual(CALLOUT_LAYOUT.EDGE_MARGIN);
    expect(layout.leaderEnd.y).toBe(-STEM_LENGTH);
    expect(layout.leaderEnd.x).toBe(0);
  });

  it('leaves the anchor uncovered in a viewer too small for any clean placement', () => {
    const anchor = { x: 100, y: 300 };
    const layout = layoutCallout({ anchor, card: CARD, viewport: { width: 620, height: 420 } });
    const cardTop = anchor.y + layout.card.y;
    const cardLeft = anchor.x + layout.card.x;
    const isCovered =
      anchor.x >= cardLeft &&
      anchor.x <= cardLeft + CARD.width &&
      anchor.y >= cardTop &&
      anchor.y <= cardTop + CARD.height;

    expect(cardTop).toBeGreaterThanOrEqual(TOP_INSET);
    expect(isCovered).toBe(false);
  });

  it('keeps the previous placement while it still fits, so the card does not jump as the view moves', () => {
    const anchor = { x: 500, y: 600 };

    const layout = layoutCallout({
      anchor,
      card: CARD,
      viewport: VIEWPORT,
      previous: CalloutPlacement.RIGHT,
    });

    expect(layout.placement).toBe(CalloutPlacement.RIGHT);
    expect(layout.card.x).toBe(STEM_LENGTH);
  });

  it('moves on from the previous placement once it no longer fits', () => {
    const layout = layoutCallout({
      anchor: { x: 500, y: 600 },
      card: CARD,
      viewport: VIEWPORT,
      previous: CalloutPlacement.BELOW,
    });

    expect(layout.placement).toBe(CalloutPlacement.ABOVE);
  });

  it('keeps the card clear of the panels over the viewer', () => {
    const anchor = { x: 300, y: 600 };

    const layout = layoutCallout({
      anchor,
      card: CARD,
      viewport: VIEWPORT,
      insets: { left: 280, right: 0 },
    });

    expect(anchor.x + layout.card.x).toBeGreaterThanOrEqual(280 + CALLOUT_LAYOUT.EDGE_MARGIN);
  });
});
