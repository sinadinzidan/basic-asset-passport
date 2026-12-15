import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import type { AssetIdentifier } from '../../../../types/asset';
import type { DiagramBox } from '../../../../types/assetDiagram';
import { DiagramBoxOverlay } from '../DiagramBoxOverlay';

const PICKED = { space: 'assets', externalId: 'FLOC-1' };
const OTHER = { space: 'assets', externalId: 'FLOC-2' };

describe(DiagramBoxOverlay.name, () => {
  let scrollIntoView: Mock<(options?: boolean | ScrollIntoViewOptions) => void>;

  beforeEach(() => {
    scrollIntoView = vi.fn<(options?: boolean | ScrollIntoViewOptions) => void>();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('draws a box for each asset on the page, the picked one marked as selected', () => {
    renderOverlay();

    const picked = screen.getByRole('button', { name: 'P-101, Selected asset' });
    const other = screen.getByRole('button', { name: 'FLOC-2' });

    expect(picked).toHaveAttribute('aria-pressed', 'true');
    expect(picked).toHaveClass('diagram-box--selected');
    expect(picked).toHaveStyle({ left: '10%', top: '20%', width: '5%', height: '10%' });
    expect(other).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: 'Page two' })).not.toBeInTheDocument();
  });

  it('brings the picked asset into view', () => {
    renderOverlay();

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', inline: 'center' });
  });

  it('reports a clicked box with the element to point at', async () => {
    const onBoxClick = vi.fn();

    renderOverlay(onBoxClick);

    await userEvent.click(screen.getByRole('button', { name: 'FLOC-2' }));

    expect(onBoxClick).toHaveBeenCalledWith(
      expect.objectContaining({ asset: OTHER }),
      screen.getByRole('button', { name: 'FLOC-2' }),
    );
  });
});

function renderOverlay(onBoxClick = vi.fn()) {
  const boxes: DiagramBox[] = [
    makeBox('b1', PICKED, 'P-101', 1),
    makeBox('b2', OTHER, null, 1),
    makeBox('b3', OTHER, 'Page two', 2),
  ];

  return render(
    <DiagramBoxOverlay
      boxes={boxes}
      page={1}
      isSelectedAsset={(asset: AssetIdentifier) => asset.externalId === PICKED.externalId}
      onBoxClick={onBoxClick}
    />,
  );
}

function makeBox(
  key: string,
  asset: AssetIdentifier,
  text: string | null,
  page: number,
): DiagramBox {
  return { key, page, x: 0.1, y: 0.2, width: 0.05, height: 0.1, asset, text };
}
