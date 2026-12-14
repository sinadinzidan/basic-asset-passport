import { afterEach, describe, expect, it, vi } from 'vitest';

import { THREE_D_BACKGROUND_TOKEN } from '../../constants/threeD';
import { readSceneBackground } from '../sceneBackground';

describe(readSceneBackground.name, () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("reads the background from the theme's CSS variable", () => {
    // Arrange
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createPixelContext());

    // Act
    const background = readSceneBackground(
      themedElement({ [THREE_D_BACKGROUND_TOKEN]: '#102030' }),
    );

    // Assert
    expect(background.getHexString()).toBe('102030');
  });

  it('falls back to white when the theme leaves the colour out', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createPixelContext());

    expect(readSceneBackground(themedElement({})).getHexString()).toBe('ffffff');
  });

  it('falls back to white when the browser cannot draw', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    const background = readSceneBackground(
      themedElement({ [THREE_D_BACKGROUND_TOKEN]: '#102030' }),
    );

    expect(background.getHexString()).toBe('ffffff');
  });
});

const HEX_PAIR = /[\da-f]{2}/gi;
const HEX_RADIX = 16;
const OPAQUE = 255;

function themedElement(tokens: Record<string, string>): HTMLElement {
  const element = document.createElement('div');

  for (const [token, value] of Object.entries(tokens)) {
    element.style.setProperty(token, value);
  }

  document.body.append(element);

  return element;
}

function createPixelContext(): CanvasRenderingContext2D {
  const context: Partial<CanvasRenderingContext2D> = {
    fillStyle: '',
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    getImageData: vi.fn(() => toPixel(String(context.fillStyle))),
  };

  return context as CanvasRenderingContext2D;
}

function toPixel(hexColor: string): ImageData {
  const channels = (hexColor.match(HEX_PAIR) ?? []).map((pair) => parseInt(pair, HEX_RADIX));
  const pixel: Partial<ImageData> = { data: new Uint8ClampedArray([...channels, OPAQUE]) };

  return pixel as ImageData;
}
