import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShopInfo } from '../../types/menu';
import { Header } from './Header';
import styles from './Header.module.css';

const TEST_SHOP_INFO: ShopInfo = {
  shopName: 'សេវាកម្មធ្វើម្ហូប កែវ ប៊ុនសុង',
  menuTitle: 'តារាងរាយមុខម្ហូបរោងការ',
  tagline: 'ទទួលធ្វើម្ហូបគ្រប់ពិធី • ខេត្តសៀមរាប',
  ownerName: 'កែវ ប៊ុនសុង',
  phones: ['092 98 23 00'],
  addresses: ['ខេត្តសៀមរាប'],
  serviceNotes: ['ទទួលធ្វើម្ហូបគ្រប់ពិធី'],
  telegramUsername: 'vannceo',
  fallbackImage: '/images/fallback.webp',
};

describe('Header', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.style.removeProperty('--appbar-sticky-offset');
  });

  it('renders brand, title, tagline, and compact .actions column with Book and Cart icon buttons', async () => {
    const user = userEvent.setup();
    const onOpenBook = vi.fn();
    const onOpenBasket = vi.fn();

    const { container, rerender } = render(
      <Header
        shopInfo={TEST_SHOP_INFO}
        dishCount={2}
        packageCount={1}
        onOpenBook={onOpenBook}
        onOpenBasket={onOpenBasket}
      />,
    );

    const shopNameEl = screen.getByText(TEST_SHOP_INFO.shopName);
    const titleEl = screen.getByRole('heading', { level: 1, name: TEST_SHOP_INFO.menuTitle });
    const taglineEl = screen.getByText(TEST_SHOP_INFO.tagline);
    expect(shopNameEl).toBeInTheDocument();
    expect(titleEl).toBeInTheDocument();
    expect(taglineEl).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: 'បើកសៀវភៅមុខម្ហូប' });
    expect(bookBtn).toHaveAttribute('title', 'បើកសៀវភៅមុខម្ហូប');
    expect(bookBtn).toHaveClass(styles.bookButton);
    const bookSvg = bookBtn.querySelector(`svg.${styles.bookIcon}`);
    expect(bookSvg).not.toBeNull();
    expect(bookSvg).toHaveAttribute('aria-hidden', 'true');
    expect(bookSvg).toHaveAttribute('focusable', 'false');

    const basketBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)',
    });
    expect(basketBtn).toHaveAttribute('title', 'បើកកន្ត្រកម្ហូប (១ ឈុត • ២ មុខ)');
    expect(basketBtn).toHaveClass(styles.basketButton, styles.basketButtonActive);

    const cartSvg = basketBtn.querySelector(`svg.${styles.cartIcon}`);
    expect(cartSvg).not.toBeNull();
    expect(cartSvg).toHaveAttribute('aria-hidden', 'true');
    expect(cartSvg).toHaveAttribute('focusable', 'false');

    const singleBadge = basketBtn.querySelector(`.${styles.basketBadge}`);
    expect(singleBadge).not.toBeNull();
    expect(singleBadge).toHaveAttribute('aria-hidden', 'true');
    expect(singleBadge).toHaveTextContent('៣');
    expect(basketBtn).not.toHaveTextContent('កន្ត្រកម្ហូប');

    const innerEl = container.querySelector(`header > .${styles.inner}`);
    expect(innerEl).not.toBeNull();
    const columns = Array.from(innerEl!.children);
    expect(columns).toHaveLength(2);

    const [brandColumn, actionColumn] = columns;
    expect(brandColumn).toHaveClass(styles.brandGroup);
    expect(brandColumn).toContainElement(shopNameEl);
    expect(brandColumn).toContainElement(titleEl);
    expect(brandColumn).toContainElement(taglineEl);
    expect(actionColumn).toHaveClass(styles.actions);
    expect(Array.from(actionColumn.children)).toEqual([bookBtn, basketBtn]);

    await user.click(bookBtn);
    expect(onOpenBook).toHaveBeenCalledTimes(1);
    expect(onOpenBook).toHaveBeenCalledWith(bookBtn);

    await user.click(basketBtn);
    expect(onOpenBasket).toHaveBeenCalledTimes(1);
    expect(onOpenBasket).toHaveBeenCalledWith(basketBtn);

    rerender(
      <Header
        shopInfo={TEST_SHOP_INFO}
        dishCount={10}
        packageCount={2}
        onOpenBasket={onOpenBasket}
      />,
    );
    expect(Array.from(innerEl!.children)).toHaveLength(2);
    const cartOnlyActions = innerEl!.children[1];
    expect(cartOnlyActions).toHaveClass(styles.actions);
    const multiBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (២ ឈុត • ១០ មុខ)',
    });
    expect(Array.from(cartOnlyActions.children)).toEqual([multiBtn]);
    expect(screen.queryByRole('button', { name: 'បើកសៀវភៅមុខម្ហូប' })).not.toBeInTheDocument();
    expect(multiBtn).toHaveAttribute('title', 'បើកកន្ត្រកម្ហូប (២ ឈុត • ១០ មុខ)');
    expect(multiBtn.querySelector(`.${styles.basketBadge}`)).toHaveTextContent('១២');

    rerender(<Header shopInfo={TEST_SHOP_INFO} onOpenBook={onOpenBook} />);
    expect(Array.from(innerEl!.children)).toHaveLength(2);
    const bookOnlyActions = innerEl!.children[1];
    expect(bookOnlyActions).toHaveClass(styles.actions);
    const bookOnlyBtn = screen.getByRole('button', { name: 'បើកសៀវភៅមុខម្ហូប' });
    expect(Array.from(bookOnlyActions.children)).toEqual([bookOnlyBtn]);
    expect(screen.queryByRole('button', { name: /បើកកន្ត្រកម្ហូប/ })).not.toBeInTheDocument();

    rerender(
      <Header
        shopInfo={TEST_SHOP_INFO}
        dishCount={0}
        packageCount={0}
        onOpenBasket={onOpenBasket}
      />,
    );
    const emptyBtn = screen.getByRole('button', {
      name: 'បើកកន្ត្រកម្ហូប (០ មុខ)',
    });
    expect(emptyBtn).toHaveAttribute('title', 'បើកកន្ត្រកម្ហូប (០ មុខ)');
    expect(emptyBtn).not.toHaveClass(styles.basketButtonActive);
    expect(emptyBtn.querySelector(`svg.${styles.cartIcon}`)).not.toBeNull();
    expect(emptyBtn.querySelector(`.${styles.basketBadge}`)).toBeNull();

    rerender(<Header shopInfo={TEST_SHOP_INFO} />);
    expect(Array.from(innerEl!.children)).toEqual([brandColumn]);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('clamps negative counts safely and supports legacy basketCount prop', () => {
    const onOpenBasket = vi.fn();

    const { rerender } = render(
      <Header
        shopInfo={TEST_SHOP_INFO}
        dishCount={-3}
        packageCount={-1}
        onOpenBasket={onOpenBasket}
      />,
    );

    const clampedBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' });
    expect(clampedBtn).toHaveAttribute('title', 'បើកកន្ត្រកម្ហូប (០ មុខ)');
    expect(clampedBtn).not.toHaveClass(styles.basketButtonActive);
    expect(clampedBtn.querySelector(`.${styles.basketBadge}`)).toBeNull();

    rerender(
      <Header shopInfo={TEST_SHOP_INFO} basketCount={5} onOpenBasket={onOpenBasket} />,
    );
    const legacyBtn = screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (៥ មុខ)' });
    expect(legacyBtn).toHaveAttribute('title', 'បើកកន្ត្រកម្ហូប (៥ មុខ)');
    expect(legacyBtn).toHaveClass(styles.basketButtonActive);
    expect(legacyBtn.querySelector(`.${styles.basketBadge}`)).toHaveTextContent('៥');
  });

  it('syncs --appbar-sticky-offset with Math.ceil, disables sticky on short or oversized viewports, and cleans up on unmount', () => {
    const originalInnerHeight = window.innerHeight;
    const originalResizeObserverDescriptor = Object.getOwnPropertyDescriptor(
      window,
      'ResizeObserver',
    );
    let mockHeaderHeight = 64.2;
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
        if (this.tagName === 'HEADER') {
          return {
            width: 375,
            height: mockHeaderHeight,
            top: 0,
            left: 0,
            bottom: mockHeaderHeight,
            right: 375,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          } as DOMRect;
        }
        return {
          width: 0,
          height: 0,
          top: 0,
          left: 0,
          bottom: 0,
          right: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        } as DOMRect;
      });

    try {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
      Object.defineProperty(window, 'ResizeObserver', {
        configurable: true,
        writable: true,
        value: MockResizeObserver,
      });

      const { container, unmount } = render(<Header shopInfo={TEST_SHOP_INFO} />);
      const headerEl = container.querySelector('header');
      expect(headerEl).not.toBeNull();
      expect(observeMock).toHaveBeenCalledWith(headerEl);
      expect(headerEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe(
        '65px',
      );

      act(() => {
        mockHeaderHeight = 79.1;
        resizeObserverCallback?.([], {} as ResizeObserver);
      });
      expect(headerEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe(
        '80px',
      );

      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 480 });
        window.dispatchEvent(new Event('resize'));
      });
      expect(headerEl).toHaveAttribute('data-sticky', 'false');
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe('0px');

      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
        mockHeaderHeight = 201;
        window.dispatchEvent(new Event('resize'));
      });
      expect(headerEl).toHaveAttribute('data-sticky', 'false');
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe('0px');

      act(() => {
        mockHeaderHeight = 0;
        window.dispatchEvent(new Event('resize'));
      });
      expect(headerEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe('0px');

      unmount();
      expect(disconnectMock).toHaveBeenCalledTimes(1);
      expect(document.documentElement.style.getPropertyValue('--appbar-sticky-offset')).toBe('');
    } finally {
      rectSpy.mockRestore();
      if (originalResizeObserverDescriptor) {
        Object.defineProperty(window, 'ResizeObserver', originalResizeObserverDescriptor);
      } else {
        delete (window as { ResizeObserver?: unknown }).ResizeObserver;
      }
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      });
    }
  });

  it('tracks data-scrolled via passive scroll listener and reads initial scrollY on mount', () => {
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeListenerSpy = vi.spyOn(window, 'removeEventListener');
    let currentScrollY = 12;

    try {
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        get: () => currentScrollY,
      });

      const { container, unmount } = render(<Header shopInfo={TEST_SHOP_INFO} />);
      const headerEl = container.querySelector('header');
      expect(headerEl).toHaveAttribute('data-scrolled', 'true');

      const scrollRegistration = addListenerSpy.mock.calls.find(([type]) => type === 'scroll');
      expect(scrollRegistration?.[2]).toEqual({ passive: true });
      const registeredListener = scrollRegistration?.[1];

      act(() => {
        currentScrollY = 4;
        fireEvent.scroll(window);
      });
      expect(headerEl).toHaveAttribute('data-scrolled', 'false');

      act(() => {
        currentScrollY = 0;
        fireEvent.scroll(window);
      });
      expect(headerEl).toHaveAttribute('data-scrolled', 'false');

      act(() => {
        currentScrollY = 5;
        fireEvent.scroll(window);
      });
      expect(headerEl).toHaveAttribute('data-scrolled', 'true');

      unmount();
      expect(removeListenerSpy).toHaveBeenCalledWith('scroll', registeredListener);
    } finally {
      if (originalScrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
      } else {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      }
    }
  });
});
