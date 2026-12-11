import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { TwinAsset, TwinNodeDetails } from '../../../../types/twin';
import { TwinAssetCallout } from '../TwinAssetCallout';

describe(TwinAssetCallout.name, () => {
  it('shows the asset with its description, badge, size and first metadata fields', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    const card = screen.getByRole('group', { name: 'CDF asset 27-PA-001' });

    expect(within(card).getByText('27-PA-001')).toBeInTheDocument();
    expect(within(card).getByText('Seawater lift pump')).toBeInTheDocument();
    expect(within(card).getByText('Asset')).toBeInTheDocument();
    expect(within(card).getByText('1.2 × 0.8 × 2.0 m')).toBeInTheDocument();
    expect(within(card).getByText('2')).toBeInTheDocument();
    expect(within(card).getByText('CLASS')).toBeInTheDocument();
  });

  it('shows six metadata fields and counts the rest', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    expect(screen.queryByText('SAP')).not.toBeInTheDocument();
    expect(screen.getByText('+1 more field')).toBeInTheDocument();
  });

  it('falls back to a generic description', () => {
    render(<TwinAssetCallout asset={{ ...ASSET, description: undefined }} node={NODE} />);

    expect(screen.getByText('CDF asset')).toBeInTheDocument();
  });

  it('keeps the details scrollable from the keyboard', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    expect(screen.getByRole('region', { name: 'Asset details' })).toHaveAttribute('tabindex', '0');
  });

  it('has no time series and no link to the asset page', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    expect(screen.queryByRole('button', { name: 'See details' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Time series' })).not.toBeInTheDocument();
  });

  it('closes from its close button', async () => {
    const onClose = vi.fn();

    render(<TwinAssetCallout asset={ASSET} node={NODE} onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has no close button without a handler', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('shows the whole asset id on hover when it is cut short', () => {
    render(<TwinAssetCallout asset={ASSET} node={NODE} />);

    expect(screen.getByText(ASSET.assetKey)).toHaveAttribute('title', ASSET.assetKey);
  });

  it('leaves the size out until the asset’s own node is loaded', () => {
    render(<TwinAssetCallout asset={ASSET} node={{ ...NODE, nodeId: 99 }} />);

    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

const ASSET: TwinAsset = {
  assetKey: 'space:7001',
  name: '27-PA-001',
  description: 'Seawater lift pump',
  metadata: [
    { key: 'SITE', value: 'VPH' },
    { key: 'AREA', value: 'Utilities' },
    { key: 'SYSTEM', value: '27' },
    { key: 'TYPE', value: 'Pump' },
    { key: 'VENDOR', value: 'Framo' },
    { key: 'CLASS', value: 'Rotating' },
    { key: 'SAP', value: '1004211' },
  ],
  nodeId: 42,
  treeIndex: 900,
  subtreeSize: 120,
  mappedNodeCount: 2,
};

const NODE: TwinNodeDetails = {
  nodeId: 42,
  treeIndex: 900,
  name: 'PUMP-ASSY',
  depth: 5,
  subtreeSize: 120,
  box: { min: [0, 0, 0], max: [1.2, 0.8, 2] },
  properties: [],
};
