export enum TwinCanvas {
  THREE_D = 'THREE_D',
  PID = 'PID',
}

export const TWIN_CANVAS_LABELS: Record<TwinCanvas, string> = {
  [TwinCanvas.THREE_D]: '3D',
  [TwinCanvas.PID]: 'P&ID',
};

export const DEFAULT_TWIN_CANVAS = TwinCanvas.THREE_D;

export function isTwinCanvas(value: unknown): value is TwinCanvas {
  return value === TwinCanvas.THREE_D || value === TwinCanvas.PID;
}
