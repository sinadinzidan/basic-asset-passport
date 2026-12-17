import { describe, expect, it } from 'vitest';

import { TimeseriesPreviewKind } from '../../../enums/timeseriesPreviewKind';
import { toCalloutSparkline } from '../calloutSparkline';

describe(toCalloutSparkline.name, () => {
  it('draws a sparkline from a ready preview with enough points', () => {
    const sparkline = toCalloutSparkline({
      kind: TimeseriesPreviewKind.READY,
      points: [
        { timestamp: 0, value: 1 },
        { timestamp: 1000, value: 2 },
      ],
    });

    expect(sparkline?.linePath).toMatch(/^M/);
    expect(sparkline?.lastPoint).toBeDefined();
  });

  it('draws nothing from a single point', () => {
    expect(
      toCalloutSparkline({
        kind: TimeseriesPreviewKind.READY,
        points: [{ timestamp: 0, value: 1 }],
      }),
    ).toBeNull();
  });

  it('draws nothing for a preview that is not ready', () => {
    expect(toCalloutSparkline({ kind: TimeseriesPreviewKind.LOADING })).toBeNull();
    expect(toCalloutSparkline({ kind: TimeseriesPreviewKind.EMPTY })).toBeNull();
  });
});
