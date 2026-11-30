import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_LABEL,
  DEFAULT_SCROLL_THRESHOLD,
  ScrollToTopButton,
} from './ScrollToTopButton';

const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');

function mockScrollY(initialValue: number) {
  let currentScrollY = initialValue;
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    get: () => currentScrollY,
  });
  return (nextValue: number) => {
    currentScrollY = nextValue;
    fireEvent.scroll(window);
  };
}

describe('ScrollToTopButton', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if (originalScrollYDescriptor) {
      Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
    } else {
      delete (window as { scrollY?: number }).scrollY;
    }
    if (originalMatchMediaDescriptor) {
      Object.defineProperty(window, 'matchMedia', originalMatchMediaDescriptor);
    } else {
      delete (window as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('stays hidden at scrollY = 0 and scrollY === threshold, then mounts past threshold and hides again when scrolled back', () => {
    const scrollTo = mockScrollY(0);
    const { container } = render(<ScrollToTopButton />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: DEFAULT_LABEL })).not.toBeInTheDocument();

    act(() => {
      scrollTo(DEFAULT_SCROLL_THRESHOLD);
    });
    expect(container).toBeEmptyDOMElement();

    act(() => {
      scrollTo(DEFAULT_SCROLL_THRESHOLD + 1);
    });
    const button = screen.getByRole('button', { name: DEFAULT_LABEL });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-label', 'ត្រឡប់ទៅខាងលើ');
    expect(button).toHaveAttribute('title', 'ត្រឡប់ទៅខាងលើ');
    expect(button).toHaveAttribute('data-has-floating-basket', 'false');

    act(() => {
      scrollTo(DEFAULT_SCROLL_THRESHOLD);
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('mounts immediately when pre-scrolled past threshold, registers a passive scroll listener, and cleans up on unmount', () => {
    mockScrollY(500);
    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeListenerSpy = vi.spyOn(window, 'removeEventListener');

    const { unmount } = render(<ScrollToTopButton threshold={400} hasFloatingBasket />);

    const button = screen.getByRole('button', { name: DEFAULT_LABEL });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('data-has-floating-basket', 'true');

    const scrollRegistration = addListenerSpy.mock.calls.find(([type]) => type === 'scroll');
    expect(scrollRegistration).toBeDefined();
    expect(scrollRegistration?.[2]).toEqual({ passive: true });
    const registeredListener = scrollRegistration?.[1];

    unmount();
    expect(removeListenerSpy).toHaveBeenCalledWith('scroll', registeredListener);
  });

  it('reflects hasFloatingBasket attribute updates and custom label', () => {
    mockScrollY(420);
    const { rerender } = render(<ScrollToTopButton hasFloatingBasket={false} />);

    let button = screen.getByRole('button', { name: DEFAULT_LABEL });
    expect(button).toHaveAttribute('data-has-floating-basket', 'false');

    rerender(<ScrollToTopButton hasFloatingBasket label="ឡើងលើ" />);
    button = screen.getByRole('button', { name: 'ឡើងលើ' });
    expect(button).toHaveAttribute('data-has-floating-basket', 'true');
    expect(button).toHaveAttribute('title', 'ឡើងលើ');
  });

  it('scrolls smoothly by default and uses instant scroll when prefers-reduced-motion matches', async () => {
    const user = userEvent.setup();
    mockScrollY(450);
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    render(<ScrollToTopButton />);
    const button = screen.getByRole('button', { name: DEFAULT_LABEL });

    await user.click(button);
    expect(scrollToSpy).toHaveBeenLastCalledWith({ top: 0, behavior: 'smooth' });

    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: matchMediaMock,
    });

    await user.click(button);
    expect(matchMediaMock).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
    expect(scrollToSpy).toHaveBeenLastCalledWith({ top: 0, behavior: 'auto' });
  });
});
