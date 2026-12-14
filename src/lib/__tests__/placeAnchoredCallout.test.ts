import { describe, expect, it } from 'vitest';

import { CALLOUT_LAYOUT } from '../../constants/threeD';
import { CalloutPlacement } from '../../enums/calloutPlacement';
import { placeAnchoredCallout } from '../placeAnchoredCallout';

const VIEWPORT = { width: 1000, height: 700 };

describe(placeAnchoredCallout.name, () => {
  it('moves the overlay origin onto the anchor', () => {
    const element = document.createElement('div');

    placeAnchoredCallout(element, { x: 120, y: 340 }, VIEWPORT);

    expect(element.style.transform).toBe('translate(120px, 340px)');
  });

  it('lays out the card and leader around the anchor and remembers the placement', () => {
    const element = buildCallout();

    placeAnchoredCallout(element, { x: 500, y: 600 }, VIEWPORT);

    expect(element.dataset.calloutPlacement).toBe(CalloutPlacement.ABOVE);
    expect(element.querySelector('line')?.getAttribute('y2')).toBe(
      String(-CALLOUT_LAYOUT.STEM_LENGTH),
    );
  });

  it('tells the card how tall it may be: the viewer less the room above it and the tools below', () => {
    const element = buildCallout();

    placeAnchoredCallout(element, { x: 500, y: 600 }, VIEWPORT);

    const card = element.querySelector<HTMLElement>('[data-callout-card]');

    expect(card?.style.getPropertyValue('--callout-max-height')).toBe(
      `${VIEWPORT.height - CALLOUT_LAYOUT.TOP_INSET - CALLOUT_LAYOUT.BOTTOM_INSET}px`,
    );
  });

  it('keeps the remembered placement on the next frame while it fits', () => {
    const element = buildCallout();

    element.dataset.calloutPlacement = CalloutPlacement.RIGHT;

    placeAnchoredCallout(element, { x: 500, y: 600 }, VIEWPORT);

    expect(element.dataset.calloutPlacement).toBe(CalloutPlacement.RIGHT);
  });
});

function buildCallout(): HTMLElement {
  const element = document.createElement('div');

  element.innerHTML =
    '<svg><line data-callout-leader x1="0" y1="0" x2="0" y2="0"></line></svg><div data-callout-card></div>';

  return element;
}
