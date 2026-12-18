import { describe, expect, it } from 'vitest';

import { formatMissingWidgetModelMessage } from '../revealWidgetMessage';

describe(formatMissingWidgetModelMessage.name, () => {
  it('names the revision the widget did not show', () => {
    expect(formatMissingWidgetModelMessage(111)).toBe(
      'The Reveal widget did not show the CAD model of revision 111.',
    );
  });
});
