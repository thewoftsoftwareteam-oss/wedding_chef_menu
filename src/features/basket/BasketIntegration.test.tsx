import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import headerStyles from '../../components/Header/Header.module.css';
import { STORAGE_KEY } from './basketStorage';

describe('Basket integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('toggles dishes across DishCard and DishDialog without nested buttons and persists across reload', async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<App />);

    expect(container.querySelectorAll('article button button')).toHaveLength(0);

    const selectCardBtn = screen.getByRole('button', {
      name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក',
    });
    expect(selectCardBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(selectCardBtn);
    expect(
      screen.getByRole('button', { name: 'ដក ប្រហិតស្រួយ ចេញពីកន្ត្រក' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }).querySelector(
        `.${headerStyles.basketBadge}`,
      ),
    ).toHaveTextContent('១');
    expect(screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ មុខ)' })).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    // Open DishDialog for a second dish and select it from inside the dialog
    const secondDetailBtn = screen.getByRole('button', {
      name: 'មើលរូប និងព័ត៌មាន ភ្លាបង្គា',
    });
    await user.click(secondDetailBtn);
    const dialog = screen.getByRole('dialog');
    const dialogToggle = within(dialog).getByRole('button', { name: 'រើសម្ហូបដាក់កន្ត្រក' });
    await user.click(dialogToggle);
    expect(
      within(dialog).getByRole('button', { name: '✓ បានរើសក្នុងកន្ត្រក' }),
    ).toHaveAttribute('aria-pressed', 'true');

    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (២ មុខ)' })).toBeInTheDocument();

    // Simulate reload with stale unpublished dish-75 injected into localStorage
    unmount();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-01', 'dish-75', 'dish-04', 'unknown'] }),
    );

    render(<App />);
    expect(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (២ មុខ)' })).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01","dish-04"]}');
  });

  it('supports copy list with success/error feedback, single removal, clear-all confirmation, and focus management', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ dishIds: ['dish-01', 'dish-04'] }),
    );

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<App />);

    const floatingBtn = screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (២ មុខ)' });
    await user.click(floatingBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('១. ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(within(dialog).getByText('២. ភ្លាបង្គា')).toBeInTheDocument();

    // Test broken thumbnail fallback inside BasketDialog
    const firstThumb = within(dialog).getByAltText('ប្រហិតស្រួយ');
    fireEvent.error(firstThumb);
    expect(firstThumb).toHaveAttribute('src', '/images/fallback.webp');

    // Copy list success
    await user.click(within(dialog).getByRole('button', { name: 'ចម្លងបញ្ជីម្ហូប' }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock.mock.calls[0][0]).toContain('ប្រហិតស្រួយ');
    expect(writeTextMock.mock.calls[0][0]).toContain('ភ្លាបង្គា');
    expect(within(dialog).getByRole('status')).toHaveTextContent('បានចម្លងបញ្ជីម្ហូបរួចរាល់');

    // Single-item removal keeps dialog active & updates count
    await user.click(within(dialog).getByRole('button', { name: 'ដក ប្រហិតស្រួយ ចេញ' }));
    expect(within(dialog).queryByText('១. ប្រហិតស្រួយ')).not.toBeInTheDocument();
    expect(within(dialog).getByText('១. ភ្លាបង្គា')).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-04"]}');

    // Copy failure fallback when clipboard rejects and execCommand is unavailable
    writeTextMock.mockRejectedValueOnce(new Error('NotAllowedError'));
    document.execCommand = vi.fn().mockReturnValue(false);
    await user.click(within(dialog).getByRole('button', { name: 'ចម្លងបញ្ជីម្ហូប' }));
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ',
    );

    // Inline clear-all confirmation -> cancel keeps item, confirm clears & focuses return button
    await user.click(within(dialog).getByRole('button', { name: 'លុបបញ្ជីទាំងមូល' }));
    const cancelBtn = within(dialog).getByRole('button', { name: 'បោះបង់' });
    expect(cancelBtn).toHaveFocus();
    await user.click(cancelBtn);
    expect(within(dialog).getByText('១. ភ្លាបង្គា')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'លុបបញ្ជីទាំងមូល' }));
    await user.click(within(dialog).getByRole('button', { name: 'បញ្ជាក់ការលុប' }));

    expect(
      within(dialog).getByText('មិនទាន់មានម្ហូបក្នុងកន្ត្រកនៅឡើយទេ'),
    ).toBeInTheDocument();
    const returnBtn = within(dialog).getByRole('button', { name: 'ត្រឡប់ទៅមីនុយ' });
    expect(returnBtn).toHaveFocus();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":[]}');

    // Closing after clearing when opened from unmounted floating button returns focus safely to header basket trigger
    await user.click(returnBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' })).toHaveFocus();
  });

  it('traps Tab and restores focus to Header basket button on Escape', async () => {
    const user = userEvent.setup();
    render(<App />);

    const headerBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' });
    await user.click(headerBtn);

    const dialog = screen.getByRole('dialog');
    const emptyMsg = within(dialog).getByText('មិនទាន់មានម្ហូបក្នុងកន្ត្រកនៅឡើយទេ');
    const closeBtn = within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' });

    await user.click(emptyMsg);
    await user.tab();
    expect(closeBtn).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(headerBtn).toHaveFocus();
  });

  it('supports selecting packages from card and dialog, mixed package + dish persistence, pruning, copy list, and remove focus safety', async () => {
    const user = userEvent.setup();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const { container, unmount } = render(<App />);
    expect(container.querySelectorAll('article button button')).toHaveLength(0);

    await user.click(
      screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្ត្រក' }),
    );
    expect(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ ឈុត)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ ឈុត)' })).toBeInTheDocument();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
      '{"dishIds":[],"packageIds":["pkg-traditional"]}',
    );

    // Add a second package via PackageDialog and one individual dish
    await user.click(
      screen.getByRole('button', { name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការពិសេស' }),
    );
    const pkgDialog = screen.getByRole('dialog');
    await user.click(within(pkgDialog).getByRole('button', { name: 'រើសឈុតនេះដាក់កន្ត្រក' }));
    await user.keyboard('{Escape}');

    await user.click(
      screen.getByRole('button', { name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក' }),
    );
    expect(
      screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (២ ឈុត • ១ មុខ)' }).querySelector(
        `.${headerStyles.basketBadge}`,
      ),
    ).toHaveTextContent('៣');

    // Simulate reload with invalid/unpublished package & dish IDs in localStorage
    unmount();
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        dishIds: ['dish-01', 'dish-75'],
        packageIds: ['pkg-traditional', 'pkg-unknown', 'pkg-traditional'],
      }),
    );

    render(<App />);
    const reloadedHeaderBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (១ ឈុត • ១ មុខ)',
    });
    expect(reloadedHeaderBtn).toBeInTheDocument();
    expect(reloadedHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toHaveTextContent('២');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
      '{"dishIds":["dish-01"],"packageIds":["pkg-traditional"]}',
    );

    // Open BasketDialog and inspect mixed package + dish sections, fallback thumb, and copy text
    await user.click(screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ ឈុត • ១ មុខ)' }));
    const basketDialog = screen.getByRole('dialog');
    expect(within(basketDialog).getByText('ឈុតម្ហូបរោងការដែលបានរើស')).toBeInTheDocument();
    expect(within(basketDialog).getByText('១. កញ្ចប់មង្គលការប្រពៃណី')).toBeInTheDocument();
    expect(within(basketDialog).getByText('មុខម្ហូបរើសបន្ថែម')).toBeInTheDocument();
    expect(within(basketDialog).getByText('១. ប្រហិតស្រួយ')).toBeInTheDocument();

    const pkgThumb = within(basketDialog).getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    fireEvent.error(pkgThumb);
    expect(pkgThumb).toHaveAttribute('src', '/images/fallback.webp');

    await user.click(within(basketDialog).getByRole('button', { name: 'ចម្លងបញ្ជីម្ហូប' }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    const copiedText = writeTextMock.mock.calls[0][0] as string;
    expect(copiedText).toContain('១ ឈុត • ១ មុខ');
    expect(copiedText).toContain('កញ្ចប់មង្គលការប្រពៃណី');
    expect(copiedText).toContain('ញាំបង្គាជើងមាន់');
    expect(copiedText).toContain('មុខម្ហូបរើសបន្ថែម');
    expect(copiedText).toContain('ប្រហិតស្រួយ');

    // Removing the package while dish remains focuses remaining dish remove button cleanly
    await user.click(
      within(basketDialog).getByRole('button', { name: 'ដក កញ្ចប់មង្គលការប្រពៃណី ចេញ' }),
    );
    expect(within(basketDialog).queryByText('ឈុតម្ហូបរោងការដែលបានរើស')).not.toBeInTheDocument();
    expect(within(basketDialog).queryByText('មុខម្ហូបរើសបន្ថែម')).not.toBeInTheDocument();
    const remainingRemoveBtn = within(basketDialog).getByRole('button', {
      name: 'ដក ប្រហិតស្រួយ ចេញ',
    });
    expect(remainingRemoveBtn).toHaveFocus();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    // Removing final dish moves focus to ត្រឡប់ទៅមីនុយ and omits Header corner badge
    await user.click(remainingRemoveBtn);
    expect(within(basketDialog).getByRole('button', { name: 'ត្រឡប់ទៅមីនុយ' })).toHaveFocus();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":[]}');

    await user.click(within(basketDialog).getByRole('button', { name: 'ត្រឡប់ទៅមីនុយ' }));
    const clearedHeaderBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' });
    expect(clearedHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toBeNull();
    expect(screen.queryByRole('button', { name: /^មើលកន្ត្រកម្ហូប/ })).not.toBeInTheDocument();
  });

  it('synchronizes Header corner Khmer badge from 0 to 1 to 3 across reload and back to 0 while keeping BasketFloatingButton', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const initialHeaderBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' });
    expect(initialHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toBeNull();
    expect(screen.queryByRole('button', { name: /^មើលកន្ត្រកម្ហូប/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក' }));
    const oneItemHeaderBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' });
    expect(oneItemHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toHaveTextContent('១');
    expect(screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ មុខ)' })).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្ត្រក' }),
    );
    await user.click(screen.getByRole('button', { name: 'រើស ភ្លាបង្គា ដាក់ក្នុងកន្ត្រក' }));
    const threeItemsHeaderBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)',
    });
    expect(threeItemsHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toHaveTextContent('៣');
    expect(
      screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)' }),
    ).toBeInTheDocument();

    unmount();
    render(<App />);
    const reloadedBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)',
    });
    expect(reloadedBtn.querySelector(`.${headerStyles.basketBadge}`)).toHaveTextContent('៣');
    expect(
      screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ដក ប្រហិតស្រួយ ចេញពីកន្ត្រក' }));
    await user.click(
      screen.getByRole('button', { name: 'ដក កញ្ចប់មង្គលការប្រពៃណី ចេញពីកន្ត្រក' }),
    );
    await user.click(screen.getByRole('button', { name: 'ដក ភ្លាបង្គា ចេញពីកន្ត្រក' }));

    const zeroHeaderBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' });
    expect(zeroHeaderBtn.querySelector(`.${headerStyles.basketBadge}`)).toBeNull();
    expect(screen.queryByRole('button', { name: /^មើលកន្ត្រកម្ហូប/ })).not.toBeInTheDocument();
  });

  it('toggles ScrollToTopButton visibility on scroll, updates basket clearance attribute, and scrolls to top on click', async () => {
    const user = userEvent.setup();
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    let currentScrollY = 0;

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      get: () => currentScrollY,
    });
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    try {
      render(<App />);
      expect(screen.queryByRole('button', { name: 'ត្រឡប់ទៅខាងលើ' })).not.toBeInTheDocument();

      act(() => {
        currentScrollY = 400;
        fireEvent.scroll(window);
      });

      const scrollTopButton = screen.getByRole('button', { name: 'ត្រឡប់ទៅខាងលើ' });
      expect(scrollTopButton).toHaveAttribute('data-has-floating-basket', 'false');

      await user.click(
        screen.getByRole('button', { name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក' }),
      );
      expect(scrollTopButton).toHaveAttribute('data-has-floating-basket', 'true');

      await user.click(scrollTopButton);
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    } finally {
      if (originalScrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
      } else {
        delete (window as { scrollY?: number }).scrollY;
      }
    }
  });

  it('updates --floating-basket-offset from wrapped BasketFloatingButton height and cleans up on empty and unmount', async () => {
    const user = userEvent.setup();
    const originalResizeObserverDescriptor = Object.getOwnPropertyDescriptor(
      window,
      'ResizeObserver',
    );
    const originalGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    let mockBasketHeight = 127.6;
    let resizeObserverCallback: ResizeObserverCallback | null = null;
    const observeMock = vi.fn();
    const disconnectMock = vi.fn();

    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeObserverCallback = callback;
      }
      observe = observeMock;
      unobserve = vi.fn();
      disconnect = disconnectMock;
    }

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (
          this.tagName === 'BUTTON' &&
          this.getAttribute('aria-label')?.startsWith('មើលកន្ត្រកម្ហូប')
        ) {
          return {
            width: 240,
            height: mockBasketHeight,
            top: 0,
            left: 0,
            bottom: mockBasketHeight,
            right: 240,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          } as DOMRect;
        }
        return originalGetBoundingClientRect.call(this);
      });

    try {
      Object.defineProperty(window, 'ResizeObserver', {
        configurable: true,
        writable: true,
        value: MockResizeObserver,
      });

      const { unmount } = render(<App />);
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('');

      await user.click(
        screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្ត្រក' }),
      );
      const floatingBtn = screen.getByRole('button', { name: 'មើលកន្ត្រកម្ហូប (១ ឈុត)' });
      expect(observeMock).toHaveBeenCalledWith(floatingBtn);
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('140px');

      act(() => {
        mockBasketHeight = 160.2;
        resizeObserverCallback?.([], {} as ResizeObserver);
      });
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('173px');

      act(() => {
        mockBasketHeight = 0;
        resizeObserverCallback?.([], {} as ResizeObserver);
      });
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('');

      act(() => {
        mockBasketHeight = 127.6;
        resizeObserverCallback?.([], {} as ResizeObserver);
      });
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('140px');

      await user.click(
        screen.getByRole('button', { name: 'ដក កញ្ចប់មង្គលការប្រពៃណី ចេញពីកន្ត្រក' }),
      );
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('');

      await user.click(
        screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្ត្រក' }),
      );
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('140px');

      unmount();
      expect(disconnectMock).toHaveBeenCalled();
      expect(
        document.documentElement.style.getPropertyValue('--floating-basket-offset'),
      ).toBe('');
    } finally {
      rectSpy.mockRestore();
      if (originalResizeObserverDescriptor) {
        Object.defineProperty(window, 'ResizeObserver', originalResizeObserverDescriptor);
      } else {
        delete (window as { ResizeObserver?: unknown }).ResizeObserver;
      }
      document.documentElement.style.removeProperty('--floating-basket-offset');
      document.documentElement.style.removeProperty('--appbar-sticky-offset');
    }
  });
});
