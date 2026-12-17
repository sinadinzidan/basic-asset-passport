import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { CriticalityPin } from '../../../../types/twin';
import { TwinCriticalityPins } from '../TwinCriticalityPins';

const PIN: CriticalityPin = {
  key: '1:61',
  assetKey: 'reg:FLOC-61',
  revisionId: 1,
  nodeId: 61,
  treeIndex: 110,
  name: 'Feed pump',
  criticality: 'A - High criticality',
};

describe(TwinCriticalityPins.name, () => {
  it('renders each pin hidden until the viewer places it, keyed for the viewer', () => {
    render(<TwinCriticalityPins pins={[PIN]} layerRef={vi.fn()} onPick={vi.fn()} />);

    const pin = screen.getByRole('button', {
      hidden: true,
      name: 'Open Feed pump, A - High criticality',
    });

    expect(pin).toHaveAttribute('data-criticality-pin', '1:61');
    expect(pin).toHaveClass('invisible');
    expect(pin).toHaveTextContent('Feed pump');
    expect(pin).toHaveTextContent('A - High criticality');
  });

  it('hands the layer that holds the pins to the viewer', () => {
    const layerReference = vi.fn();

    render(<TwinCriticalityPins pins={[]} layerRef={layerReference} onPick={vi.fn()} />);

    expect(layerReference).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });

  it('picks the asset of a clicked pin', async () => {
    const onPick = vi.fn();

    render(<TwinCriticalityPins pins={[PIN]} layerRef={vi.fn()} onPick={onPick} />);
    const pin = screen.getByRole('button', { hidden: true });

    pin.style.visibility = 'visible';
    await userEvent.click(pin);

    expect(onPick).toHaveBeenCalledWith(PIN);
  });
});
