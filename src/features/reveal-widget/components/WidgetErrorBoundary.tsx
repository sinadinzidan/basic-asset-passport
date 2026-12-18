import { Component, type ReactNode } from 'react';

import { toError } from '../../../lib/toError';

type WidgetErrorBoundaryProps = {
  onError: (error: Error) => void;
  children: ReactNode;
};

type WidgetErrorBoundaryState = {
  hasError: boolean;
};

export class WidgetErrorBoundary extends Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WidgetErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown): void {
    this.props.onError(toError(error));
  }

  render(): ReactNode {
    return this.state.hasError ? null : this.props.children;
  }
}
