import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TwinScenePicker } from '../TwinScenePicker';

describe(TwinScenePicker.name, () => {
  it('shows the chosen scene', () => {
    render(<TwinScenePicker scenes={SCENES} selectedSceneKey={OFFSHORE.key} onSelect={vi.fn()} />);

    expect(screen.getByRole('combobox', { name: 'Scene' })).toHaveTextContent('Offshore platform');
  });

  it('reports the scene picked from the list', async () => {
    const onSelect = vi.fn();

    render(<TwinScenePicker scenes={SCENES} selectedSceneKey={OFFSHORE.key} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Scene' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Compressor station' }));

    expect(onSelect).toHaveBeenCalledWith(COMPRESSOR.key);
  });

  it('is disabled and says so while the scenes load', () => {
    render(<TwinScenePicker scenes={[]} onSelect={vi.fn()} isLoading />);

    const picker = screen.getByRole('combobox', { name: 'Scene' });

    expect(picker).toHaveTextContent('Loading scenes…');
    expect(picker).toBeDisabled();
  });

  it('says when the scenes could not be listed', () => {
    render(<TwinScenePicker scenes={[]} onSelect={vi.fn()} hasError />);

    const picker = screen.getByRole('combobox', { name: 'Scene' });

    expect(picker).toHaveTextContent('Scenes unavailable');
    expect(picker).toBeDisabled();
  });

  it('says when the project has no scenes', () => {
    render(<TwinScenePicker scenes={[]} onSelect={vi.fn()} />);

    const picker = screen.getByRole('combobox', { name: 'Scene' });

    expect(picker).toHaveTextContent('No scenes');
    expect(picker).toBeDisabled();
  });
});

const OFFSHORE = { key: 'scene:offshore_platform', name: 'Offshore platform' };
const COMPRESSOR = { key: 'scene:compressor_station', name: 'Compressor station' };
const SCENES = [OFFSHORE, COMPRESSOR];
