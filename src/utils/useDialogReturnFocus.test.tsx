import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useDialogReturnFocus } from './useDialogReturnFocus';

describe('useDialogReturnFocus', () => {
  it('restores focus to connected trigger or fallback with preventScroll: true', async () => {
    const user = userEvent.setup();
    const triggerFocusSpy = vi.fn();

    function Harness({ removeTrigger }: { removeTrigger?: boolean }) {
      const fallbackRef = useRef<HTMLButtonElement>(null);
      const { selectedItem, open, close } = useDialogReturnFocus<string>(fallbackRef);

      return (
        <div>
          {!removeTrigger ? (
            <button
              type="button"
              onClick={(event) => {
                vi.spyOn(event.currentTarget, 'focus').mockImplementation(triggerFocusSpy);
                open('item-1', event.currentTarget);
              }}
            >
              បើក
            </button>
          ) : null}
          <button ref={fallbackRef} type="button">
            ជំនួស
          </button>
          {selectedItem ? (
            <button type="button" onClick={close}>
              បិទ
            </button>
          ) : null}
        </div>
      );
    }

    const { rerender } = render(<Harness />);
    const fallbackBtn = screen.getByRole('button', { name: 'ជំនួស' });
    const fallbackFocusSpy = vi.spyOn(fallbackBtn, 'focus').mockImplementation(() => {});

    await user.click(screen.getByRole('button', { name: 'បើក' }));
    await user.click(screen.getByRole('button', { name: 'បិទ' }));
    expect(triggerFocusSpy).toHaveBeenCalledWith({ preventScroll: true });

    await user.click(screen.getByRole('button', { name: 'បើក' }));
    rerender(<Harness removeTrigger />);
    await user.click(screen.getByRole('button', { name: 'បិទ' }));
    expect(fallbackFocusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });
});
