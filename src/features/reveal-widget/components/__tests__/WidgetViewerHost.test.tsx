import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeFakeWidget, makeThrowingBinding } from '../../__mocks__/FakeRevealWidget';
import { WidgetViewerHost } from '../WidgetViewerHost';

describe(WidgetViewerHost.name, () => {
  it('mounts the widget with the signed-in client, the app name and tracking off', () => {
    const widget = makeFakeWidget();
    const sdk = makeOfflineSdkClient();

    render(
      <WidgetViewerHost
        binding={widget.binding}
        sdk={sdk}
        isCoreDataModelOnly
        onController={vi.fn()}
        onViewer={vi.fn()}
        onError={vi.fn()}
      />,
    );

    expect(widget.receivedProps[0]).toMatchObject({
      viewerOptions: { sdk, useCoreDm: true },
      appIdentifier: 'asset-passport',
      tracking: { disabled: true },
    });
  });

  it('reports the controller and the viewer of the widget', () => {
    const widget = makeFakeWidget();
    const onController = vi.fn();
    const onViewer = vi.fn();

    render(
      <WidgetViewerHost
        binding={widget.binding}
        sdk={makeOfflineSdkClient()}
        isCoreDataModelOnly={false}
        onController={onController}
        onViewer={onViewer}
        onError={vi.fn()}
      />,
    );

    expect(onController).toHaveBeenCalledWith(widget.controller);
    expect(onViewer).toHaveBeenCalledWith(widget.viewer);
  });

  it('reports a widget that fails to start', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const onError = vi.fn();

    render(
      <WidgetViewerHost
        binding={makeThrowingBinding(new Error('WebGL is not available'))}
        sdk={makeOfflineSdkClient()}
        isCoreDataModelOnly
        onController={vi.fn()}
        onViewer={vi.fn()}
        onError={onError}
      />,
    );

    expect(onError).toHaveBeenCalledWith(new Error('WebGL is not available'));
  });
});
