import type { CellContext } from '@tanstack/react-table';
import { flexRender } from '@tanstack/react-table';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeAssetListItem } from '../../../__mocks__/assets';
import { makeNavigationStore } from '../../../__mocks__/navigation';
import { FUNCTIONAL_LOCATION_LABEL } from '../../../constants/labels';
import { NavigationStoreContext } from '../../../hooks/general/useNavigationState';
import type { AssetListItem } from '../../../types/asset';
import { ASSET_COLUMNS } from '../AssetColumns';

function renderCell(columnIndex: number, asset: AssetListItem) {
  const context = {
    row: { original: asset },
  } as Partial<CellContext<AssetListItem, unknown>> as CellContext<AssetListItem, unknown>;

  return render(
    <NavigationStoreContext.Provider value={makeNavigationStore()}>
      {flexRender(ASSET_COLUMNS[columnIndex].cell, context)}
    </NavigationStoreContext.Provider>,
  );
}

describe('ASSET_COLUMNS', () => {
  it('lists the columns in display order', () => {
    const keys = ASSET_COLUMNS.map((column) =>
      'accessorKey' in column ? column.accessorKey : undefined,
    );

    expect(keys).toEqual([
      'plantName',
      'externalId',
      'name',
      'description',
      'flocStatus',
      'abcIndicatorName',
      undefined,
    ]);
  });

  it('shows the values of a complete asset', () => {
    const asset = makeAssetListItem();

    renderCell(0, asset);
    renderCell(1, asset);
    renderCell(2, asset);
    renderCell(3, asset);
    renderCell(5, asset);

    expect(screen.getByText('North Plant')).toBeInTheDocument();
    expect(screen.getByText('FLOC-100')).toBeInTheDocument();
    expect(screen.getByText('Cooling Water Pump')).toBeInTheDocument();
    expect(screen.getByText('North process cooling system')).toBeInTheDocument();
    expect(screen.getByText('A - High criticality')).toBeInTheDocument();
  });

  it('labels missing values instead of leaving cells blank', () => {
    const asset = makeAssetListItem({
      plantName: null,
      name: null,
      description: null,
      abcIndicatorName: null,
    });

    renderCell(0, asset);
    renderCell(2, asset);
    renderCell(3, asset);
    renderCell(5, asset);

    expect(screen.getAllByText('Not provided')).toHaveLength(2);
    expect(screen.getByText('Unnamed asset')).toBeInTheDocument();
    expect(screen.getByText('No description')).toBeInTheDocument();
  });

  it('shows an Operating status as active', () => {
    renderCell(4, makeAssetListItem({ flocStatus: 'Operating' }));

    expect(screen.getByText('Operating').closest('[data-tone]')).toHaveAttribute(
      'data-tone',
      'active',
    );
  });

  it('shows any other status as neutral', () => {
    renderCell(4, makeAssetListItem({ flocStatus: 'IN SERVICE' }));

    expect(screen.getByText('IN SERVICE').closest('[data-tone]')).toHaveAttribute(
      'data-tone',
      'neutral',
    );
  });

  it('shows a maintenance status as a warning', () => {
    renderCell(4, makeAssetListItem({ flocStatus: 'Under maintenance' }));

    expect(screen.getByText('Under maintenance').closest('[data-tone]')).toHaveAttribute(
      'data-tone',
      'warning',
    );
  });

  it.each([
    ['A - High criticality', 'error'],
    ['B - Medium criticality', 'warning'],
    ['C - Low criticality', 'success'],
  ] as const)('shows %s as a %s pill', (criticality, tone) => {
    renderCell(5, makeAssetListItem({ abcIndicatorName: criticality }));

    expect(screen.getByText(criticality).closest('[data-tone]')).toHaveAttribute('data-tone', tone);
  });

  it('says the criticality is not provided when it is missing', () => {
    renderCell(5, makeAssetListItem({ abcIndicatorName: null }));

    expect(screen.getByText('Not provided')).toBeInTheDocument();
  });

  it('ends with a Show in 3D button for the asset', () => {
    renderCell(6, makeAssetListItem());

    expect(screen.getByRole('button', { name: 'Show in 3D' })).toBeInTheDocument();
  });

  it('says the status is not provided when it is missing', () => {
    renderCell(4, makeAssetListItem({ flocStatus: null }));

    expect(screen.getByText('Not provided')).toBeInTheDocument();
  });

  it('gives every column a plain text header, which also names its options menu', () => {
    expect(ASSET_COLUMNS.map((column) => column.header)).toEqual([
      'Plant',
      FUNCTIONAL_LOCATION_LABEL,
      'Asset name',
      'Description',
      'Status',
      'Criticality',
      '3D',
    ]);
  });
});
