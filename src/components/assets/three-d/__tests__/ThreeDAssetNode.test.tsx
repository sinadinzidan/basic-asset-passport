import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import { getInstanceKey } from '../../../../lib/instanceKey';
import type { ThreeDAssetTree } from '../../../../types/threeDAssetTree';
import { ThreeDAssetNode } from '../ThreeDAssetNode';
import { ThreeDAssetTreeContext } from '../threeDAssetTreeContext';

const PUMP = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump', childCount: 2 });
const CHILD = makeAssetListItem({ externalId: 'FLOC-3', name: 'Strainer 1', childCount: 0 });

describe(ThreeDAssetNode.name, () => {
  it('marks the selected asset as pressed and shows its child count', () => {
    renderNode({ selectedKey: getInstanceKey(PUMP) });

    expect(screen.getByRole('button', { name: /^Pump/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('2 child assets')).toBeInTheDocument();
  });

  it('selects the asset and toggles its children', async () => {
    const onSelect = vi.fn();
    const onToggle = vi.fn();

    renderNode({ onSelect, branches: { isExpanded: () => false, onToggle } });
    await userEvent.click(screen.getByRole('button', { name: /^Pump/ }));

    expect(onSelect).toHaveBeenCalledWith(PUMP);
    expect(onToggle).toHaveBeenCalledWith(PUMP);
  });

  it('shows the children given by the tree once expanded', () => {
    renderNode({
      branches: { isExpanded: () => true, onToggle: vi.fn(), childrenOf: () => [CHILD] },
    });

    expect(screen.getByRole('button', { name: /^Strainer 1/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hide child assets of Pump' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('shows the plant only when the list asks for it', () => {
    renderNode({ isPlantShown: false });

    expect(screen.queryByText('North Plant')).not.toBeInTheDocument();
  });

  it('cannot be used outside the asset tree', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<ThreeDAssetNode asset={PUMP} />)).toThrow(/ThreeDAssetTreeContext/);
  });

  function renderNode(overrides: Partial<ThreeDAssetTree>) {
    const tree: ThreeDAssetTree = { isPlantShown: true, onSelect: vi.fn(), ...overrides };

    return render(
      <ThreeDAssetTreeContext.Provider value={tree}>
        <ul>
          <ThreeDAssetNode asset={PUMP} />
        </ul>
      </ThreeDAssetTreeContext.Provider>,
    );
  }
});
