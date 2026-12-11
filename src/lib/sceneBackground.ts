import { Color } from 'three';

import { THREE_D_BACKGROUND_TOKEN } from '../constants/threeD';

const PIXEL_SIZE = 1;
const RED_OFFSET = 0;
const GREEN_OFFSET = 1;
const BLUE_OFFSET = 2;
const CHANNEL_MAXIMUM = 255;

function toColor(cssColor: string, context: CanvasRenderingContext2D | null): Color {
  if (!context || !cssColor) return new Color();

  context.clearRect(0, 0, PIXEL_SIZE, PIXEL_SIZE);
  context.fillStyle = cssColor;
  context.fillRect(0, 0, PIXEL_SIZE, PIXEL_SIZE);

  const pixel = context.getImageData(0, 0, PIXEL_SIZE, PIXEL_SIZE).data;

  return new Color(
    pixel[RED_OFFSET] / CHANNEL_MAXIMUM,
    pixel[GREEN_OFFSET] / CHANNEL_MAXIMUM,
    pixel[BLUE_OFFSET] / CHANNEL_MAXIMUM,
  ).convertSRGBToLinear();
}

export function readSceneBackground(element: HTMLElement): Color {
  const cssColor = getComputedStyle(element).getPropertyValue(THREE_D_BACKGROUND_TOKEN).trim();
  const canvas = document.createElement('canvas');

  canvas.width = PIXEL_SIZE;
  canvas.height = PIXEL_SIZE;

  return toColor(cssColor, canvas.getContext('2d', { willReadFrequently: true }));
}
