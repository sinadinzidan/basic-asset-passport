import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ALL_SITES_LABEL, SITE_FILTER_LABEL } from '../../../constants/assets';
import { AssetSiteFilter } from '../AssetSiteFilter';

describe(AssetSiteFilter.name, () => {
  it('shows all sites when no site is chosen', () => {
    render(<AssetSiteFilter value="" sites={['Ruwais']} isLoading={false} onChange={vi.fn()} />);

    expect(screen.getByRole('combobox', { name: SITE_FILTER_LABEL })).toHaveTextContent(
      ALL_SITES_LABEL,
    );
  });

  it('shows the chosen site', () => {
    render(
      <AssetSiteFilter value="Ruwais" sites={['Ruwais']} isLoading={false} onChange={vi.fn()} />,
    );

    expect(screen.getByRole('combobox', { name: SITE_FILTER_LABEL })).toHaveTextContent('Ruwais');
  });

  it('is disabled while the sites load', () => {
    render(<AssetSiteFilter value="" sites={[]} isLoading onChange={vi.fn()} />);

    expect(screen.getByRole('combobox', { name: SITE_FILTER_LABEL })).toBeDisabled();
  });

  it('offers all sites and each site and reports the one chosen', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <AssetSiteFilter
        value=""
        sites={['North Plant', 'Ruwais']}
        isLoading={false}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: SITE_FILTER_LABEL }));

    expect(screen.getByRole('option', { name: ALL_SITES_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'North Plant' })).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Ruwais' }));

    expect(onChange).toHaveBeenCalledWith('Ruwais');
  });

  it('keeps a chosen site the list no longer has, so the filter still reads true', () => {
    render(
      <AssetSiteFilter value="Gone" sites={['Ruwais']} isLoading={false} onChange={vi.fn()} />,
    );

    expect(screen.getByRole('combobox', { name: SITE_FILTER_LABEL })).toHaveTextContent('Gone');
  });
});
