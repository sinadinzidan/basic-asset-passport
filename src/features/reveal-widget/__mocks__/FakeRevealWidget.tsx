import type { RevealWidgetController, RevealWidgetProps } from '@cognite/reveal-widget';
import { useEffect, type PropsWithChildren } from 'react';
import { vi } from 'vitest';

import type { RevealWidgetBinding, WidgetRevealViewer } from '../types/revealWidget';

export type FakeWidget = {
  binding: RevealWidgetBinding;
  viewer: WidgetRevealViewer;
  controller: RevealWidgetController;
  receivedProps: RevealWidgetProps[];
};

export function makeFakeWidget(viewer: WidgetRevealViewer = makeFakeRevealViewer()): FakeWidget {
  const controller = {
    addResource: vi.fn(() => Promise.resolve({ remove: vi.fn(() => true) })),
  } as Partial<RevealWidgetController> as RevealWidgetController;
  const receivedProps: RevealWidgetProps[] = [];

  function FakeRevealWidget({ children, ...props }: PropsWithChildren<RevealWidgetProps>) {
    const { setControllerRef } = props;

    receivedProps.push(props);

    useEffect(() => {
      setControllerRef?.(controller);

      return () => setControllerRef?.(undefined);
    }, [setControllerRef]);

    return <div data-fake-reveal-widget>{children}</div>;
  }

  return {
    binding: { RevealWidget: FakeRevealWidget, useReveal: () => viewer },
    viewer,
    controller,
    receivedProps,
  };
}

export function makeFakeRevealViewer(): WidgetRevealViewer {
  return {
    models: [],
    determineModelType: vi.fn(() => Promise.resolve('cad')),
  } as Partial<WidgetRevealViewer> as WidgetRevealViewer;
}

export function makeThrowingBinding(error: Error): RevealWidgetBinding {
  function ThrowingRevealWidget(): never {
    throw error;
  }

  return { RevealWidget: ThrowingRevealWidget, useReveal: makeFakeRevealViewer };
}
