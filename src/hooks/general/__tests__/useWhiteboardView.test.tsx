import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import {
  UseWhiteboardViewContext,
  useWhiteboardView,
  type UseWhiteboardViewContextType,
  type WhiteboardOptions,
} from '../useWhiteboardView';

const OPTIONS: WhiteboardOptions = {
  limits: { min: 0.5, max: 2 },
  step: 2,
  fitPadding: 0,
  dragThreshold: 4,
  keyPanStep: 10,
  fitKey: 'a',
};

describe(useWhiteboardView.name, () => {
  it('starts at 100% with the board at the top left', () => {
    renderBoard();

    expect(screen.getByTestId('view')).toHaveTextContent('0,0,1');
  });

  it('zooms in and out around the middle of the viewport, within the limits', () => {
    renderBoard();

    fireEvent.click(screen.getByRole('button', { name: 'in' }));
    expect(screen.getByTestId('view')).toHaveTextContent('-200,-100,2');

    fireEvent.click(screen.getByRole('button', { name: 'in' }));
    expect(screen.getByTestId('view')).toHaveTextContent('-200,-100,2');

    fireEvent.click(screen.getByRole('button', { name: 'out' }));
    fireEvent.click(screen.getByRole('button', { name: 'out' }));
    expect(screen.getByTestId('view')).toHaveTextContent('100,50,0.5');
  });

  it('zooms toward the cursor with the wheel', () => {
    renderBoard();

    fireEvent.wheel(screen.getByTestId('viewport'), { deltaY: -1000, clientX: 0, clientY: 0 });

    expect(screen.getByTestId('view')).toHaveTextContent('0,0,2');
  });

  it('pans when the board is dragged and swallows the click that ends the drag', () => {
    const onClick = vi.fn();

    renderBoard(onClick);
    const viewport = screen.getByTestId('viewport');

    fireEvent.pointerDown(viewport, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(viewport, { pointerId: 1, clientX: 40, clientY: 30 });
    fireEvent.pointerUp(viewport, { pointerId: 1, clientX: 40, clientY: 30 });
    fireEvent.click(screen.getByRole('button', { name: 'box' }));

    expect(screen.getByTestId('view')).toHaveTextContent('30,20,1');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('lets a click through when the pointer barely moved', () => {
    const onClick = vi.fn();

    renderBoard(onClick);
    const viewport = screen.getByTestId('viewport');

    fireEvent.pointerDown(viewport, { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(viewport, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.pointerUp(viewport, { pointerId: 1, clientX: 12, clientY: 11 });
    fireEvent.click(screen.getByRole('button', { name: 'box' }));

    expect(screen.getByTestId('view')).toHaveTextContent('0,0,1');
    expect(onClick).toHaveBeenCalled();
  });

  it('zooms, fits and pans with the keyboard', () => {
    renderBoard();
    const viewport = screen.getByTestId('viewport');

    fireEvent.keyDown(viewport, { key: '+' });
    expect(screen.getByTestId('view')).toHaveTextContent('-200,-100,2');

    fireEvent.keyDown(viewport, { key: '0' });
    expect(screen.getByTestId('view')).toHaveTextContent('0,0,1');

    fireEvent.keyDown(viewport, { key: 'ArrowLeft' });
    fireEvent.keyDown(viewport, { key: 'ArrowUp' });
    expect(screen.getByTestId('view')).toHaveTextContent('10,10,1');
  });

  it('fits the board again when its content changes', () => {
    const { rerender } = render(<Board fitKey="a" />, { wrapper: Sizes });

    act(() => fireEvent.click(screen.getByRole('button', { name: 'in' })));
    rerender(<Board fitKey="b" />);

    expect(screen.getByTestId('view')).toHaveTextContent('0,0,1');
  });

  it('keeps fitting while the content grows, until the user moves the board', () => {
    const resize = { notify: (): void => undefined };
    const content = { width: 0, height: 0 };
    const deps: UseWhiteboardViewContextType = {
      ...SIZES,
      measureContent: () => content,
      observeResize: (_element: HTMLElement, onResize: () => void) => {
        resize.notify = onResize;

        return vi.fn();
      },
    };

    render(
      <UseWhiteboardViewContext.Provider value={deps}>
        <Board fitKey="a" />
      </UseWhiteboardViewContext.Provider>,
    );
    content.width = 800;
    content.height = 400;
    act(() => resize.notify());
    expect(screen.getByTestId('view')).toHaveTextContent('0,0,0.5');

    fireEvent.click(screen.getByRole('button', { name: 'in' }));
    content.width = 1600;
    act(() => resize.notify());
    expect(screen.getByTestId('view')).toHaveTextContent('-200,-100,1');
  });
});

const SIZES: UseWhiteboardViewContextType = {
  measureViewport: () => ({ width: 400, height: 200 }),
  measureContent: () => ({ width: 0, height: 0 }),
  observeResize: () => vi.fn(),
};

function Sizes({ children }: { children: ReactNode }) {
  return (
    <UseWhiteboardViewContext.Provider value={SIZES}>{children}</UseWhiteboardViewContext.Provider>
  );
}

function renderBoard(onClick: () => void = vi.fn()) {
  return render(<Board fitKey="a" onClick={onClick} />, { wrapper: Sizes });
}

function Board({ fitKey, onClick = vi.fn() }: { fitKey: string; onClick?: () => void }) {
  const { view, viewportRef, contentRef, handlers, zoomIn, zoomOut } = useWhiteboardView({
    ...OPTIONS,
    fitKey,
  });
  const { x, y, scale } = view;

  return (
    <div>
      <div
        ref={viewportRef}
        data-testid="viewport"
        style={{ width: 400, height: 200 }}
        {...handlers}
      >
        <div ref={contentRef}>
          <button type="button" onClick={onClick}>
            box
          </button>
        </div>
      </div>
      <button type="button" onClick={zoomIn}>
        in
      </button>
      <button type="button" onClick={zoomOut}>
        out
      </button>
      <span data-testid="view">{`${x},${y},${scale}`}</span>
    </div>
  );
}
