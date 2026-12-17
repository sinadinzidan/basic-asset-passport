import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CalloutAnchor } from '../CalloutAnchor';

describe(CalloutAnchor.name, () => {
  it('holds its content in the card the layout moves', () => {
    const { container } = render(
      <CalloutAnchor>
        <p>Pump</p>
      </CalloutAnchor>,
    );

    expect(container.querySelector('[data-callout-card]')).toContainElement(
      screen.getByText('Pump'),
    );
  });

  it('draws a leader line and a pin from the anchor', () => {
    const { container } = render(<CalloutAnchor>Pump</CalloutAnchor>);

    expect(container.querySelector('line[data-callout-leader]')).toBeInTheDocument();
    expect(container.querySelector('[data-callout-pin]')).toBeInTheDocument();
  });
});
