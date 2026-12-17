import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import type { AssetListItem } from '../../../../types/asset';
import type { ThreeDAssetChildRowsState } from '../../../../types/threeDAssetTree';
import { ThreeDAssetChildRows } from '../ThreeDAssetChildRows';

const CHILD = makeAssetListItem({ externalId: 'FLOC-3', name: 'Strainer 1' });

describe(ThreeDAssetChildRows.name, () => {
  it('renders each child with the given row', () => {
    renderRows({ children: [CHILD] });

    expect(screen.getByRole('listitem', { name: 'Strainer 1' })).toBeInTheDocument();
  });

  it('says it is loading the children as a status row', () => {
    renderRows({ isPending: true });

    expect(screen.getByRole('status')).toHaveTextContent('Loading child assets…');
  });

  it('says when the asset has no children', () => {
    renderRows({ isChildListEmpty: true });

    expect(screen.getByText('No child assets')).toBeInTheDocument();
  });

  it('shows why the children could not be read and retries', async () => {
    const retry = vi.fn();

    renderRows({ error: new Error('403 Forbidden'), retry });
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(screen.getByRole('alert')).toHaveTextContent('403 Forbidden');
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('reads more children on see more', async () => {
    const seeMore = vi.fn();

    renderRows({ children: [CHILD], canSeeMore: true, seeMore });
    await userEvent.click(screen.getByRole('button', { name: 'See more' }));

    expect(seeMore).toHaveBeenCalledTimes(1);
  });

  function renderRows(overrides: Partial<ThreeDAssetChildRowsState>) {
    const rows: ThreeDAssetChildRowsState = {
      children: [],
      isChildListEmpty: false,
      canSeeMore: false,
      isLoadingMore: false,
      error: null,
      isFetching: false,
      isPending: false,
      seeMore: vi.fn(),
      retry: vi.fn(),
      ...overrides,
    };

    return render(<ThreeDAssetChildRows rows={rows} renderChild={renderChild} />);
  }
});

function renderChild(child: AssetListItem) {
  return (
    <li key={child.externalId} aria-label={child.name ?? child.externalId}>
      {child.name}
    </li>
  );
}
