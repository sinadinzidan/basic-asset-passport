import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeFakeWidget } from '../../__mocks__/FakeRevealWidget';
import { WidgetBindingContext } from '../../hooks/useWidgetBinding';
import { WidgetViewerBridge } from '../WidgetViewerBridge';

describe(WidgetViewerBridge.name, () => {
  it("hands over the widget's own viewer and renders nothing", () => {
    const { binding, viewer } = makeFakeWidget();
    const onViewer = vi.fn();

    const { container } = render(
      <WidgetBindingContext.Provider value={binding}>
        <WidgetViewerBridge onViewer={onViewer} />
      </WidgetBindingContext.Provider>,
    );

    expect(onViewer).toHaveBeenCalledWith(viewer);
    expect(container).toBeEmptyDOMElement();
  });
});
