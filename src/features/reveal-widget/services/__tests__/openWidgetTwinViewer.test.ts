import { act } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { makeTwinScene, PLATFORM_MODEL } from '../../../../__mocks__/threeD';
import { TwinModelKind } from '../../../../enums/twinModelKind';
import type { TwinViewerPort } from '../../../../types/twinViewer';
import { makeFakeWidget } from '../../__mocks__/FakeRevealWidget';
import { openWidgetTwinViewer } from '../openWidgetTwinViewer';

describe(openWidgetTwinViewer.name, () => {
  it("opens a twin viewer on the widget's viewer and closes the widget on dispose", async () => {
    const container = document.createElement('div');
    const widget = makeFakeWidget();
    const deferred: (() => void)[] = [];
    let opening: Promise<TwinViewerPort> | undefined;

    await act(async () => {
      opening = openWidgetTwinViewer(
        {
          container,
          sdk: makeOfflineSdkClient(),
          isCoreDataModelOnly: true,
          getScene: () => makeTwinScene(),
        },
        {
          binding: widget.binding,
          createRoot,
          defer: (callback) => deferred.push(callback),
          delay: () => Promise.resolve(),
        },
      );
    });

    const twinViewer = await opening;

    await expect(twinViewer?.determineModelKind(PLATFORM_MODEL)).resolves.toBe(TwinModelKind.CAD);

    twinViewer?.dispose();
    await act(async () => deferred.forEach((callback) => callback()));

    expect(container).toBeEmptyDOMElement();
  });
});
