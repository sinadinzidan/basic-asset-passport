import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CaseRangePreset } from '../../../../enums/caseRangePreset';
import type { CaseRangeShortcut } from '../../../../types/caseRangeShortcut';
import { CaseRangePicker } from '../CaseRangePicker';

const RANGE = {
  rangeStart: Date.parse('2026-12-14T08:00:00.000Z'),
  rangeEnd: Date.parse('2026-12-15T08:00:00.000Z'),
};
const LAST_WEEK: CaseRangeShortcut = {
  id: CaseRangePreset.LAST_WEEK,
  label: 'Last 7 days',
  rangeStart: Date.parse('2026-12-08T08:00:00.000Z'),
  rangeEnd: Date.parse('2026-12-15T08:00:00.000Z'),
};

describe(CaseRangePicker.name, () => {
  it('shows the range in UTC under its label', () => {
    renderPicker();

    expect(screen.getByRole('group', { name: 'Time range (UTC)' })).toHaveTextContent(
      /14 Dec 2026 08:00.*15 Dec 2026 08:00/,
    );
  });

  it('says when the range ends before it starts', () => {
    renderPicker({ isValid: false });

    expect(screen.getByRole('alert')).toHaveTextContent('The range must end after it starts.');
  });

  it('gives the range of a shortcut back in UTC', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    renderPicker({ onChange });
    await user.click(screen.getByRole('combobox', { name: 'Date picker' }));
    await user.click(await screen.findByText('Last 7 days'));

    expect(onChange).toHaveBeenCalledWith({
      rangeStart: LAST_WEEK.rangeStart,
      rangeEnd: LAST_WEEK.rangeEnd,
    });
  });

  function renderPicker(overrides: { isValid?: boolean; onChange?: () => void } = {}) {
    return render(
      <CaseRangePicker
        value={RANGE}
        isValid={overrides.isValid ?? true}
        shortcuts={[LAST_WEEK]}
        onChange={overrides.onChange ?? vi.fn()}
      />,
    );
  }
});
