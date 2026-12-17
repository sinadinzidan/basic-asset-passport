import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PropertyCell } from '../PropertyCell';

describe(PropertyCell.name, () => {
  it('names the value with its label', () => {
    render(
      <dl>
        <PropertyCell label="Assigned to">Kim Lee</PropertyCell>
      </dl>,
    );

    expect(screen.getByRole('term')).toHaveTextContent('Assigned to');
    expect(screen.getByRole('definition')).toHaveTextContent('Kim Lee');
  });

  it('spans the whole grid row when asked', () => {
    render(
      <dl>
        <PropertyCell label="Time series" isFullWidth>
          Flow
        </PropertyCell>
      </dl>,
    );

    expect(screen.getByRole('term').parentElement).toHaveClass('property-cell', 'col-span-full');
  });
});
