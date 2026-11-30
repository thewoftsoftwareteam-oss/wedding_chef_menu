import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Category } from '../../types/menu';
import { CategoryFilter, centerChipHorizontally } from './CategoryFilter';

const TEST_CATEGORIES: Category[] = [
  { id: 'appetizers', name: 'ម្ហូបបំពង', order: 1 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
  { id: 'desserts', name: 'បង្អែម', order: 3 },
];

describe('centerChipHorizontally', () => {
  it('bails when elements are missing, strip does not overflow, or delta is under 1px', () => {
    const listEl = document.createElement('div');
    const chipEl = document.createElement('button');
    const scrollToSpy = vi.fn();
    listEl.scrollTo = scrollToSpy;

    centerChipHorizontally(null, chipEl);
    centerChipHorizontally(listEl, null);

    Object.defineProperty(listEl, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(listEl, 'scrollWidth', { configurable: true, value: 400 });
    centerChipHorizontally(listEl, chipEl);
    expect(scrollToSpy).not.toHaveBeenCalled();

    Object.defineProperty(listEl, 'scrollWidth', { configurable: true, value: 800 });
    listEl.scrollLeft = 200;
    vi.spyOn(listEl, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      width: 400,
    } as DOMRect);
    vi.spyOn(chipEl, 'getBoundingClientRect').mockReturnValue({
      left: 150.4,
      width: 100,
    } as DOMRect);

    centerChipHorizontally(listEl, chipEl);
    expect(scrollToSpy).not.toHaveBeenCalled();
  });

  it('centers horizontally with clamped target, respects reduced motion, and falls back to scrollLeft', () => {
    const originalMatchMedia = window.matchMedia;
    const listEl = document.createElement('div');
    const chipEl = document.createElement('button');

    Object.defineProperty(listEl, 'clientWidth', { configurable: true, value: 320 });
    Object.defineProperty(listEl, 'scrollWidth', { configurable: true, value: 900 });
    listEl.scrollLeft = 0;

    vi.spyOn(listEl, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      width: 320,
    } as DOMRect);
    vi.spyOn(chipEl, 'getBoundingClientRect').mockReturnValue({
      left: 410,
      width: 100,
    } as DOMRect);

    const scrollToSpy = vi.fn();
    listEl.scrollTo = scrollToSpy;

    try {
      window.matchMedia = vi.fn().mockReturnValue({ matches: false } as MediaQueryList);
      centerChipHorizontally(listEl, chipEl);
      expect(scrollToSpy).toHaveBeenCalledWith({ left: 290, behavior: 'smooth' });

      scrollToSpy.mockClear();
      window.matchMedia = vi.fn().mockReturnValue({ matches: true } as MediaQueryList);
      centerChipHorizontally(listEl, chipEl);
      expect(scrollToSpy).toHaveBeenCalledWith({ left: 290, behavior: 'auto' });

      // Clamped to maxScrollLeft (900 - 320 = 580)
      scrollToSpy.mockClear();
      vi.spyOn(chipEl, 'getBoundingClientRect').mockReturnValue({
        left: 780,
        width: 100,
      } as DOMRect);
      centerChipHorizontally(listEl, chipEl);
      expect(scrollToSpy).toHaveBeenCalledWith({ left: 580, behavior: 'auto' });

      // Fallback to scrollLeft when scrollTo is unavailable
      Object.defineProperty(listEl, 'scrollTo', { configurable: true, value: undefined });
      centerChipHorizontally(listEl, chipEl);
      expect(listEl.scrollLeft).toBe(580);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});

describe('CategoryFilter', () => {
  it('subdues All and marks only the matched spied chip with data-scroll-active and aria-current="location"', () => {
    const allButtonRef = createRef<HTMLButtonElement>();
    const { rerender } = render(
      <CategoryFilter
        categories={TEST_CATEGORIES}
        activeCategoryId="all"
        scrollSpyCategoryId={null}
        onSelectCategory={vi.fn()}
        allButtonRef={allButtonRef}
      />,
    );

    const allBtn = screen.getByRole('button', { name: 'ទាំងអស់' });
    const appetizersBtn = screen.getByRole('button', { name: 'ម្ហូបបំពង' });
    const soupsBtn = screen.getByRole('button', { name: 'សម្ល និងស៊ុប' });

    expect(allButtonRef.current).toBe(allBtn);
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    expect(allBtn).not.toHaveAttribute('data-filter-subdued');
    expect(soupsBtn).not.toHaveAttribute('data-scroll-active');
    expect(soupsBtn).not.toHaveAttribute('aria-current');

    rerender(
      <CategoryFilter
        categories={TEST_CATEGORIES}
        activeCategoryId="all"
        scrollSpyCategoryId="soups"
        onSelectCategory={vi.fn()}
        allButtonRef={allButtonRef}
      />,
    );

    expect(allButtonRef.current).toBe(allBtn);
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    expect(allBtn).toHaveAttribute('data-filter-subdued', 'true');
    expect(soupsBtn).toHaveAttribute('aria-pressed', 'false');
    expect(soupsBtn).toHaveAttribute('data-scroll-active', 'true');
    expect(soupsBtn).toHaveAttribute('aria-current', 'location');
    expect(appetizersBtn).not.toHaveAttribute('data-scroll-active');
    expect(appetizersBtn).not.toHaveAttribute('aria-current');

    // Unknown category id or non-All activeCategoryId clears scroll-spy attributes
    rerender(
      <CategoryFilter
        categories={TEST_CATEGORIES}
        activeCategoryId="all"
        scrollSpyCategoryId="unknown"
        onSelectCategory={vi.fn()}
        allButtonRef={allButtonRef}
      />,
    );
    expect(allBtn).not.toHaveAttribute('data-filter-subdued');
    expect(soupsBtn).not.toHaveAttribute('data-scroll-active');

    rerender(
      <CategoryFilter
        categories={TEST_CATEGORIES}
        activeCategoryId="appetizers"
        scrollSpyCategoryId="soups"
        onSelectCategory={vi.fn()}
        allButtonRef={allButtonRef}
      />,
    );
    expect(allBtn).toHaveAttribute('aria-pressed', 'false');
    expect(allBtn).not.toHaveAttribute('data-filter-subdued');
    expect(appetizersBtn).toHaveAttribute('aria-pressed', 'true');
    expect(soupsBtn).not.toHaveAttribute('data-scroll-active');
    expect(soupsBtn).not.toHaveAttribute('aria-current');
  });

  it('centers overflowing chips horizontally on click and scrollSpyCategoryId change without calling scrollIntoView', async () => {
    const user = userEvent.setup();
    const onSelectCategory = vi.fn();
    const scrollIntoViewSpy = vi.fn();
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoViewSpy;

    const { container, rerender } = render(
      <CategoryFilter
        categories={TEST_CATEGORIES}
        activeCategoryId="all"
        scrollSpyCategoryId={null}
        onSelectCategory={onSelectCategory}
      />,
    );

    const listEl = container.querySelector('nav > div') as HTMLDivElement;
    const soupsBtn = screen.getByRole('button', { name: 'សម្ល និងស៊ុប' });
    const dessertsBtn = screen.getByRole('button', { name: 'បង្អែម' });
    const scrollToSpy = vi.fn();
    listEl.scrollTo = scrollToSpy;

    Object.defineProperty(listEl, 'clientWidth', { configurable: true, value: 300 });
    Object.defineProperty(listEl, 'scrollWidth', { configurable: true, value: 900 });
    listEl.scrollLeft = 0;

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this === listEl) {
          return { left: 0, width: 300 } as DOMRect;
        }
        if (this === soupsBtn) {
          return { left: 320, width: 100 } as DOMRect;
        }
        if (this === dessertsBtn) {
          return { left: 600, width: 100 } as DOMRect;
        }
        return { left: 0, width: 80 } as DOMRect;
      });

    try {
      await user.click(soupsBtn);
      expect(onSelectCategory).toHaveBeenCalledWith('soups');
      expect(scrollToSpy).toHaveBeenCalledWith({ left: 220, behavior: 'smooth' });
      expect(scrollIntoViewSpy).not.toHaveBeenCalled();

      scrollToSpy.mockClear();
      rerender(
        <CategoryFilter
          categories={TEST_CATEGORIES}
          activeCategoryId="all"
          scrollSpyCategoryId="desserts"
          onSelectCategory={onSelectCategory}
        />,
      );
      expect(scrollToSpy).toHaveBeenCalledWith({ left: 500, behavior: 'smooth' });
      expect(scrollIntoViewSpy).not.toHaveBeenCalled();
    } finally {
      rectSpy.mockRestore();
      HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});
