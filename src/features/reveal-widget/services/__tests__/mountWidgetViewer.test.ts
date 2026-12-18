import { act } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeFakeWidget, makeThrowingBinding } from '../../__mocks__/FakeRevealWidget';
import type { MountedWidgetViewer } from '../../types/revealWidget';
import { mountWidgetViewer, type MountWidgetViewerOptions } from '../mountWidgetViewer';

describe(mountWidgetViewer.name, () => {
  let container: HTMLElement;
  let deferred: (() => void)[];

  beforeEach(() => {
    container = document.createElement('div');
    document.body.append(container);
    deferred = [];
  });

  it("resolves with the widget's viewer and controller in a host inside the container", async () => {
    const widget = makeFakeWidget();

    const mounted = await mount({ binding: widget.binding });

    expect(mounted.viewer).toBe(widget.viewer);
    expect(mounted.controller).toBe(widget.controller);
    expect(mounted.host.parentElement).toBe(container);
    expect(mounted.host).toHaveClass('size-full');

    await unmountNow(mounted);
  });

  it('unmounts the widget after the current render and removes its host once', async () => {
    const mounted = await mount({ binding: makeFakeWidget().binding });

    mounted.unmount();
    mounted.unmount();

    expect(mounted.host.parentElement).toBe(container);
    expect(deferred).toHaveLength(1);

    await act(async () => deferred.forEach((callback) => callback()));

    expect(container).toBeEmptyDOMElement();
  });

  it('rejects and cleans up when the widget fails to start', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(
      mount({ binding: makeThrowingBinding(new Error('WebGL is not available')) }),
    ).rejects.toThrow('WebGL is not available');

    await act(async () => deferred.forEach((callback) => callback()));

    expect(container).toBeEmptyDOMElement();
  });

  async function mount(
    overrides: Pick<MountWidgetViewerOptions, 'binding'>,
  ): Promise<MountedWidgetViewer> {
    let pending: Promise<MountedWidgetViewer> | undefined;

    await act(async () => {
      pending = mountWidgetViewer({
        container,
        sdk: makeOfflineSdkClient(),
        isCoreDataModelOnly: true,
        createRoot,
        defer: (callback) => deferred.push(callback),
        ...overrides,
      });
      pending.catch(() => undefined);
    });

    if (!pending) throw new Error('The widget was not mounted.');

    return pending;
  }

  async function unmountNow(mounted: MountedWidgetViewer): Promise<void> {
    mounted.unmount();
    await act(async () => deferred.forEach((callback) => callback()));
  }
});
