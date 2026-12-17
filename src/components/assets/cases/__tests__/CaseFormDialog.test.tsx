import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CaseFormDialog } from '../CaseFormDialog';

type DialogProps = ComponentProps<typeof CaseFormDialog>;

describe(CaseFormDialog.name, () => {
  it('asks to open the form from its Create case button', async () => {
    const onOpenChange = vi.fn();

    renderDialog({ onOpenChange });
    await userEvent.click(screen.getByRole('button', { name: 'Create case' }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('cannot be opened, and says why, when nothing can be raised', () => {
    renderDialog({ canOpen: false, disabledHint: 'No series to raise a case on.' });

    const trigger = screen.getByRole('button', { name: 'Create case' });

    expect(trigger).toBeDisabled();
    expect(trigger).toHaveAccessibleDescription('No series to raise a case on.');
  });

  it('shows the fields and submits the form', async () => {
    const onSubmit = vi.fn();

    renderDialog({ isOpen: true, onSubmit });
    const dialog = screen.getByRole('dialog', { name: 'Create case' });

    expect(within(dialog).getByLabelText('Note')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create case' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('closes on Cancel', async () => {
    const onOpenChange = vi.fn();

    renderDialog({ isOpen: true, onOpenChange });
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('says it is saving and blocks a second submit', () => {
    renderDialog({ isOpen: true, isSaving: true, canSubmit: false });

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('shows why the case could not be saved', () => {
    renderDialog({ isOpen: true, hasSaveFailed: true, saveErrorReason: '403 Forbidden' });

    expect(screen.getByRole('alert')).toHaveTextContent('The case could not be saved');
    expect(screen.getByRole('alert')).toHaveTextContent('403 Forbidden');
  });

  function renderDialog(overrides: Partial<DialogProps> = {}) {
    const props: DialogProps = {
      isOpen: false,
      onOpenChange: vi.fn(),
      canOpen: true,
      disabledHint: 'No series.',
      isSaving: false,
      canSubmit: true,
      hasSaveFailed: false,
      saveErrorReason: null,
      onSubmit: vi.fn(),
      children: (
        <label>
          Note
          <input />
        </label>
      ),
      ...overrides,
    };

    return render(<CaseFormDialog {...props} />);
  }
});
