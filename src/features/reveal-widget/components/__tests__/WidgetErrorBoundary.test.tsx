import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WidgetErrorBoundary } from '../WidgetErrorBoundary';

describe(WidgetErrorBoundary.name, () => {
  it('renders its children while they work', () => {
    render(
      <WidgetErrorBoundary onError={vi.fn()}>
        <p>Viewer</p>
      </WidgetErrorBoundary>,
    );

    expect(screen.getByText('Viewer')).toBeInTheDocument();
  });

  it('reports a failure and renders nothing in its place', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const onError = vi.fn();

    const { container } = render(
      <WidgetErrorBoundary onError={onError}>
        <Failing />
      </WidgetErrorBoundary>,
    );

    expect(onError).toHaveBeenCalledWith(new Error('WebGL is not available'));
    expect(container).toBeEmptyDOMElement();
  });
});

function Failing(): never {
  throw new Error('WebGL is not available');
}
