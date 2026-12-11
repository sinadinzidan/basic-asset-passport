import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { TwinAsset } from '../../../../types/twin';
import { TwinAssetSearch } from '../TwinAssetSearch';

describe(TwinAssetSearch.name, () => {
  it('lists the assets in the scene before anything is typed', () => {
    renderSearch({ search: '', matchCount: 1240 });

    expect(
      screen.getByRole('searchbox', { name: 'Search assets in this scene' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('First 2 of 1,240 contextualized assets')).toBeInTheDocument();
  });

  it('counts a short model without a "first" prefix', () => {
    renderSearch({ search: '', matchCount: 2, assetCount: 2 });

    expect(screen.getByText('2 contextualized assets')).toBeInTheDocument();
  });

  it('reports what is typed', async () => {
    const onSearch = vi.fn();

    renderSearch({ search: '', onSearch });
    await userEvent.type(screen.getByRole('searchbox'), 'p');

    expect(onSearch).toHaveBeenCalledWith('p');
  });

  it('lists matches with their description, marks the picked one and picks a match when clicked', async () => {
    const onSelect = vi.fn();

    renderSearch({ onSelect, selectedAssetKey: '1' });
    await userEvent.click(screen.getByRole('button', { name: /P-201 skid/ }));

    expect(onSelect).toHaveBeenCalledWith(SKID);
    expect(screen.getByRole('button', { name: /Export pump A/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('1 mapped part')).toBeInTheDocument();
    expect(screen.getByText('2 of 7 matches · 1,240 contextualized assets')).toBeInTheDocument();
  });

  it('moves from the search field into the list with the down arrow', async () => {
    renderSearch({});

    await userEvent.click(screen.getByRole('searchbox'));
    await userEvent.keyboard('{ArrowDown}');

    expect(screen.getByRole('button', { name: /Export pump A/ })).toHaveFocus();
  });

  it('moves between assets with the arrow keys, Home and End', async () => {
    renderSearch({});

    await userEvent.click(screen.getByRole('searchbox'));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('button', { name: /P-201 skid/ })).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('button', { name: /Export pump A/ })).toHaveFocus();

    await userEvent.keyboard('{End}');
    expect(screen.getByRole('button', { name: /P-201 skid/ })).toHaveFocus();

    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('button', { name: /Export pump A/ })).toHaveFocus();
  });

  it('says when nothing matches', () => {
    renderSearch({ matches: [], matchCount: 0 });

    expect(screen.getByText('No assets match “p-201”.')).toBeInTheDocument();
  });

  it('says when the scene has no contextualized assets', () => {
    renderSearch({ matches: [], matchCount: 0, assetCount: 0 });

    expect(
      screen.getByText('No CDF assets are contextualized to the models of this scene yet.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toBeDisabled();
  });

  it('shows progress while the assets load', () => {
    renderSearch({ isLoading: true, matches: [], assetCount: 0 });

    expect(screen.getByText('Loading contextualized assets…')).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    const onRetry = vi.fn();

    renderSearch({ error: new Error('403 Forbidden'), onRetry, matches: [], assetCount: 0 });

    expect(screen.getByText('Reason: 403 Forbidden')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(onRetry).toHaveBeenCalled();
  });
});

const PUMP = buildAsset(1, 'P-201A', 'Export pump A');
const SKID = buildAsset(2, 'P-201 skid');

function renderSearch(overrides: Partial<ComponentProps<typeof TwinAssetSearch<TwinAsset>>> = {}) {
  return render(
    <TwinAssetSearch<TwinAsset>
      search="p-201"
      onSearch={vi.fn()}
      matches={[PUMP, SKID]}
      matchCount={7}
      assetCount={1240}
      getKey={(asset) => asset.assetKey}
      onSelect={vi.fn()}
      isLoading={false}
      onRetry={vi.fn()}
      {...overrides}
    />,
  );
}

function buildAsset(id: number, name: string, description?: string): TwinAsset {
  return {
    assetKey: String(id),
    name,
    description,
    metadata: [],
    nodeId: id,
    treeIndex: id,
    subtreeSize: 1,
    mappedNodeCount: 1,
  };
}
