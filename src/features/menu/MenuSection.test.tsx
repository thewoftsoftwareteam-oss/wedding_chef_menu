import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import type { Category, Dish } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import { getPublishedCategories, getPublishedDishes } from './filterDishes';
import { MenuSection } from './MenuSection';

const TEST_CATEGORIES: Category[] = [
  { id: 'appetizers', name: 'ម្ហូបបំពង', order: 1 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
  { id: 'empty-cat', name: 'ប្រភេទទទេ', order: 3 },
];

const TEST_DISHES: Dish[] = [
  {
    id: 'dish-1',
    name: 'ប្រហិតស្រួយ',
    categoryId: 'appetizers',
    image: '/images/dishes/appetizers-480.webp',
    image960: '/images/dishes/appetizers-960.webp',
    imageAlt: 'ប្រហិតស្រួយ',
    order: 1,
    isPublished: true,
    description: 'បម្រើជាមួយទឹកជ្រលក់ផ្អែមហឹរ',
  },
  {
    id: 'dish-2',
    name: 'គាវបំពង',
    categoryId: 'appetizers',
    image: '/images/dishes/appetizers-480.webp',
    image960: '/images/dishes/appetizers-960.webp',
    imageAlt: 'គាវបំពង',
    order: 2,
    isPublished: true,
  },
  {
    id: 'dish-3',
    name: 'ស៊ុបក្ដាម',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    image960: '/images/dishes/soups-960.webp',
    imageAlt: 'ស៊ុបក្ដាម',
    order: 3,
    isPublished: true,
  },
  {
    id: 'dish-4',
    name: 'ឆាមឹកម្រេច',
    categoryId: 'appetizers',
    image: '/images/dishes/appetizers-480.webp',
    image960: '/images/dishes/appetizers-960.webp',
    imageAlt: 'ឆាមឹកម្រេច',
    order: 4,
    isPublished: true,
  },
  {
    id: 'dish-5',
    name: 'តុងយ៉ាំបង្គា',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    image960: '/images/dishes/soups-960.webp',
    imageAlt: 'តុងយ៉ាំបង្គា',
    order: 5,
    isPublished: true,
  },
  {
    id: 'dish-hidden',
    name: '175-8',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    imageAlt: '175-8',
    order: 6,
    isPublished: false,
  },
];

describe('MenuSection', () => {
  it('renders published dishes under All by default and hides unpublished entries', () => {
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    expect(screen.getByRole('button', { name: 'ទាំងអស់' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('5 មុខ')).toBeInTheDocument();
    expect(screen.getByText('ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(screen.getByText('តុងយ៉ាំបង្គា')).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();

    const images = screen.getAllByRole('img');
    expect(images[0]).toHaveAttribute('loading', 'eager');
    expect(images[4]).toHaveAttribute('loading', 'lazy');
  });

  it('filters dishes by category and displays empty state when a category has no published dishes', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
    expect(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('2 មុខ')).toBeInTheDocument();
    expect(screen.getByText('ស៊ុបក្ដាម')).toBeInTheDocument();
    expect(screen.queryByText('ប្រហិតស្រួយ')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ប្រភេទទទេ' }));
    expect(screen.getByText('0 មុខ')).toBeInTheDocument();
    expect(screen.getByText('មិនមានម្ហូបក្នុងប្រភេទនេះ')).toBeInTheDocument();
  });

  it('opens DishDialog and restores focus to triggering card button on close button, Escape, and backdrop click', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const triggerButton = screen.getByRole('button', { name: /ប្រហិតស្រួយ/ });
    await user.click(triggerButton);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { name: 'ប្រហិតស្រួយ' })).toBeInTheDocument();
    expect(within(dialog).getByText('ម្ហូបបំពង')).toBeInTheDocument();
    expect(within(dialog).getByText('បម្រើជាមួយទឹកជ្រលក់ផ្អែមហឹរ')).toBeInTheDocument();
    expect(within(dialog).getByRole('img')).toHaveAttribute(
      'src',
      '/images/dishes/appetizers-960.webp',
    );

    const closeButton = within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' });
    expect(closeButton).toHaveFocus();

    await user.click(closeButton);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(triggerButton).toHaveFocus();

    await user.click(triggerButton);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(triggerButton).toHaveFocus();

    await user.click(triggerButton);
    const openDialog = screen.getByRole('dialog');
    const backdrop = openDialog.parentElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(triggerButton).toHaveFocus();
  });

  it('swaps broken card and dialog images to fallbackImage and clears srcSet without looping', async () => {
    const user = userEvent.setup();
    render(
      <MenuSection
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        fallbackImage="/images/fallback.webp"
      />,
    );

    const firstCardImg = screen.getAllByRole('img')[0];
    expect(firstCardImg).toHaveAttribute('srcset');

    fireEvent.error(firstCardImg);
    expect(firstCardImg).toHaveAttribute('src', '/images/fallback.webp');
    expect(firstCardImg).not.toHaveAttribute('srcset');

    // Second error should stay stable on fallback without switching src again.
    fireEvent.error(firstCardImg);
    expect(firstCardImg).toHaveAttribute('src', '/images/fallback.webp');

    await user.click(screen.getByRole('button', { name: /ប្រហិតស្រួយ/ }));
    const dialogImg = within(screen.getByRole('dialog')).getByRole('img');
    expect(dialogImg).toHaveAttribute('src', '/images/dishes/appetizers-960.webp');

    fireEvent.error(dialogImg);
    expect(dialogImg).toHaveAttribute('src', '/images/fallback.webp');
    expect(dialogImg).not.toHaveAttribute('srcset');
  });

  it('keeps Tab and Shift+Tab inside DishDialog after clicking non-focusable dialog content', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const triggerButton = screen.getByRole('button', { name: /ប្រហិតស្រួយ/ });
    await user.click(triggerButton);

    const dialog = screen.getByRole('dialog');
    const heading = within(dialog).getByRole('heading', { name: 'ប្រហិតស្រួយ' });
    const closeButton = within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' });

    await user.click(heading);
    expect(closeButton).not.toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.click(heading);
    await user.tab({ shift: true });
    expect(closeButton).toHaveFocus();
  });

  it('renders seeded categories in order, derives counts and dish images from DISHES, and keeps 175-8 hidden', async () => {
    const user = userEvent.setup();
    const sortedCategories = getPublishedCategories(CATEGORIES);
    const publishedDishes = getPublishedDishes(DISHES);

    render(
      <MenuSection
        categories={CATEGORIES}
        dishes={DISHES}
        fallbackImage="/images/fallback.webp"
      />,
    );

    const categoryNav = screen.getByRole('navigation', { name: 'ប្រភេទមុខម្ហូប' });
    const chipLabels = within(categoryNav)
      .getAllByRole('button')
      .map((button) => button.textContent);
    expect(chipLabels).toEqual(['ទាំងអស់', ...sortedCategories.map((category) => category.name)]);

    expect(screen.getByText(`${publishedDishes.length} មុខ`)).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();
    expect(screen.getAllByText('ចាបបំពង')).toHaveLength(1);

    const placeholderSamples = publishedDishes
      .filter((dish) => dish.image === '/images/fallback.webp')
      .slice(0, 4);
    for (const sample of placeholderSamples) {
      const cardImg = screen.getByAltText(sample.name);
      expect(cardImg).toHaveAttribute('src', '/images/fallback.webp');
      expect(cardImg).not.toHaveAttribute('srcset');

      await user.click(
        screen.getByRole('button', {
          name: `មើលរូប និងព័ត៌មាន ${sample.name}`,
        }),
      );
      const dialog = screen.getByRole('dialog');
      const dialogImg = within(dialog).getByRole('img');
      expect(dialogImg).toHaveAttribute('src', '/images/fallback.webp');
      expect(dialogImg).not.toHaveAttribute('srcset');
      await user.click(within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' }));
    }

    const uniqueSamples = publishedDishes
      .filter((dish) => dish.image !== '/images/fallback.webp')
      .slice(0, 4);
    for (const sample of uniqueSamples) {
      const cardImg = screen.getByAltText(sample.name);
      expect(cardImg).toHaveAttribute('src', `/images/dishes/${sample.id}-480.webp`);
      expect(cardImg).toHaveAttribute('srcset');

      await user.click(
        screen.getByRole('button', {
          name: `មើលរូប និងព័ត៌មាន ${sample.name}`,
        }),
      );
      const dialog = screen.getByRole('dialog');
      const dialogImg = within(dialog).getByRole('img');
      expect(dialogImg).toHaveAttribute('src', `/images/dishes/${sample.id}-960.webp`);
      await user.click(within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' }));
    }

    for (const category of sortedCategories) {
      await user.click(within(categoryNav).getByRole('button', { name: category.name }));
      const expectedInCategory = publishedDishes.filter((dish) => dish.categoryId === category.id);
      expect(screen.getByText(`${expectedInCategory.length} មុខ`)).toBeInTheDocument();

      if (expectedInCategory.length === 0) {
        expect(screen.getByText('មិនមានម្ហូបក្នុងប្រភេទនេះ')).toBeInTheDocument();
      } else {
        expect(
          screen.getAllByRole('button', { name: /^មើលរូប និងព័ត៌មាន / }),
        ).toHaveLength(expectedInCategory.length);
        expect(screen.getByText(expectedInCategory[0].name)).toBeInTheDocument();
        expect(
          screen.getByText(expectedInCategory[expectedInCategory.length - 1].name),
        ).toBeInTheDocument();
      }
      expect(screen.queryByText('175-8')).not.toBeInTheDocument();
    }
  });

  it('filters dishes via SearchInput with CategoryFilter, handles empty search state, and restores input focus on clear', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    await user.type(searchInput, 'បង្គា');
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('តុងយ៉ាំបង្គា')).toBeInTheDocument();
    expect(screen.queryByText('ប្រហិតស្រួយ')).not.toBeInTheDocument();

    // Clear button next to the input clears query and returns focus to the search input.
    await user.click(screen.getByRole('button', { name: 'សម្អាតការស្វែងរក' }));
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
    expect(screen.getByText('5 មុខ')).toBeInTheDocument();

    // Search with no results under ALL hides the category-reset button, showing clear search only.
    await user.type(searchInput, 'គ្មានមុខម្ហូប');
    const emptyStatus = screen.getByRole('status');
    expect(within(emptyStatus).getByText('មិនមានមុខម្ហូបត្រូវនឹង «គ្មានមុខម្ហូប»')).toBeInTheDocument();
    expect(within(emptyStatus).queryByRole('button', { name: 'បង្ហាញប្រភេទទាំងអស់' })).not.toBeInTheDocument();
    await user.click(within(emptyStatus).getByRole('button', { name: 'សម្អាតការស្វែងរក' }));
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
    expect(screen.getByText('5 មុខ')).toBeInTheDocument();

    // Search matching another category while filtered offers «បង្ហាញប្រភេទទាំងអស់» to widen results.
    await user.click(screen.getByRole('button', { name: 'ម្ហូបបំពង' }));
    await user.type(searchInput, 'ស៊ុប');
    expect(screen.getByText('0 មុខ')).toBeInTheDocument();
    const categoryEmptyStatus = screen.getByRole('status');
    await user.click(within(categoryEmptyStatus).getByRole('button', { name: 'បង្ហាញប្រភេទទាំងអស់' }));
    expect(screen.getByRole('button', { name: 'ទាំងអស់' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('ស៊ុបក្ដាម')).toBeInTheDocument();
  });

  it('syncs --menu-sticky-offset and disables sticky pinning on short viewports or oversized toolbars', () => {
    const originalInnerHeight = window.innerHeight;
    let mockControlsHeight = 112;

    const searchInput = () => screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    const getStickyEl = () => {
      let node: HTMLElement | null = searchInput();
      while (node && !node.hasAttribute('data-sticky')) {
        node = node.parentElement;
      }
      return node;
    };

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.hasAttribute('data-sticky')) {
          return {
            width: 375,
            height: mockControlsHeight,
            top: 0,
            left: 0,
            bottom: mockControlsHeight,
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
      const { unmount } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

      const stickyEl = getStickyEl();
      expect(stickyEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe('124px');

      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
        window.dispatchEvent(new Event('resize'));
      });
      expect(stickyEl).toHaveAttribute('data-sticky', 'false');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe('0px');

      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
        mockControlsHeight = 300;
        window.dispatchEvent(new Event('resize'));
      });
      expect(stickyEl).toHaveAttribute('data-sticky', 'false');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe('0px');

      unmount();
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe('');
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });

  it('sets data-transition="idle" initially, remounts with data-transition="enter" on category switch, and ignores active chip re-clicks', async () => {
    const user = userEvent.setup();
    const { container } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const getResultsWrapper = () => container.querySelector('[data-transition]');
    const initialWrapper = getResultsWrapper();
    expect(initialWrapper).not.toBeNull();
    expect(initialWrapper).toHaveAttribute('data-transition', 'idle');

    await user.click(screen.getByRole('button', { name: 'ទាំងអស់' }));
    expect(getResultsWrapper()).toBe(initialWrapper);
    expect(getResultsWrapper()).toHaveAttribute('data-transition', 'idle');

    await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
    const switchedWrapper = getResultsWrapper();
    expect(switchedWrapper).not.toBe(initialWrapper);
    expect(switchedWrapper).toHaveAttribute('data-transition', 'enter');

    await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
    expect(getResultsWrapper()).toBe(switchedWrapper);
  });

  it('preserves wrapper and DishCard DOM nodes while typing non-empty results, and transitions on empty crossings and clear with input focus intact', async () => {
    const user = userEvent.setup();
    const { container } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const getResultsWrapper = () => container.querySelector('[data-transition]');
    const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    const initialWrapper = getResultsWrapper();
    const initialShrimpCard = screen.getByText('តុងយ៉ាំបង្គា').closest('article');
    expect(initialShrimpCard).not.toBeNull();

    await user.type(searchInput, 'ប');
    expect(getResultsWrapper()).toBe(initialWrapper);
    expect(getResultsWrapper()).toHaveAttribute('data-transition', 'idle');
    expect(screen.getByText('តុងយ៉ាំបង្គា').closest('article')).toBe(initialShrimpCard);

    await user.type(searchInput, 'ង្គា');
    expect(getResultsWrapper()).toBe(initialWrapper);
    expect(getResultsWrapper()).toHaveAttribute('data-transition', 'idle');
    expect(screen.getByText('តុងយ៉ាំបង្គា').closest('article')).toBe(initialShrimpCard);

    await user.type(searchInput, 'x');
    const emptyWrapper = getResultsWrapper();
    expect(emptyWrapper).not.toBe(initialWrapper);
    expect(emptyWrapper).toHaveAttribute('data-transition', 'enter');
    expect(searchInput).toHaveFocus();

    await user.type(searchInput, 'y');
    expect(getResultsWrapper()).toBe(emptyWrapper);
    expect(searchInput).toHaveFocus();

    const emptyStatus = screen.getByRole('status');
    await user.click(within(emptyStatus).getByRole('button', { name: 'សម្អាតការស្វែងរក' }));
    const clearedFromEmptyWrapper = getResultsWrapper();
    expect(clearedFromEmptyWrapper).not.toBe(emptyWrapper);
    expect(clearedFromEmptyWrapper).toHaveAttribute('data-transition', 'enter');
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();

    await user.type(searchInput, 'បង្គា');
    expect(getResultsWrapper()).toBe(clearedFromEmptyWrapper);
    await user.click(screen.getByRole('button', { name: 'សម្អាតការស្វែងរក' }));
    const clearedInlineWrapper = getResultsWrapper();
    expect(clearedInlineWrapper).not.toBe(clearedFromEmptyWrapper);
    expect(clearedInlineWrapper).toHaveAttribute('data-transition', 'enter');
    expect(searchInput).toHaveValue('');
    expect(searchInput).toHaveFocus();
  });

  it('resets to All with data-transition="enter" and focuses the All chip when clicking បង្ហាញប្រភេទទាំងអស់', async () => {
    const user = userEvent.setup();
    const { container } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    await user.click(screen.getByRole('button', { name: 'ម្ហូបបំពង' }));
    await user.type(searchInput, 'ស៊ុប');

    const beforeResetWrapper = container.querySelector('[data-transition]');
    await user.click(screen.getByRole('button', { name: 'បង្ហាញប្រភេទទាំងអស់' }));

    const allChip = screen.getByRole('button', { name: 'ទាំងអស់' });
    expect(allChip).toHaveAttribute('aria-pressed', 'true');
    expect(allChip).toHaveFocus();

    const afterResetWrapper = container.querySelector('[data-transition]');
    expect(afterResetWrapper).not.toBe(beforeResetWrapper);
    expect(afterResetWrapper).toHaveAttribute('data-transition', 'enter');
    expect(screen.getByText('ស៊ុបក្ដាម')).toBeInTheDocument();
  });

  it('restores vertical scroll on category switch only when scrolled deep in sticky mode', async () => {
    const user = userEvent.setup();
    const originalInnerHeight = window.innerHeight;
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    let stickyTop = 0;
    const stickyHeight = 100;
    let resultsTop = -250;
    const mockScrollY = 600;

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.hasAttribute('data-sticky')) {
          return {
            width: 375,
            height: stickyHeight,
            top: stickyTop,
            left: 0,
            bottom: stickyTop + stickyHeight,
            right: 375,
            x: 0,
            y: stickyTop,
            toJSON: () => ({}),
          } as DOMRect;
        }
        if (this.hasAttribute('data-transition')) {
          return {
            width: 375,
            height: 1200,
            top: resultsTop,
            left: 0,
            bottom: resultsTop + 1200,
            right: 375,
            x: 0,
            y: resultsTop,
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
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        get: () => mockScrollY,
      });

      const { container } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);
      expect(scrollToSpy).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 238, behavior: 'auto' });

      scrollToSpy.mockClear();
      await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
      expect(scrollToSpy).not.toHaveBeenCalled();

      await user.type(screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' }), 'ស៊ុប');
      expect(scrollToSpy).not.toHaveBeenCalled();

      resultsTop = stickyHeight - 8;
      await user.click(screen.getByRole('button', { name: 'ម្ហូបបំពង' }));
      expect(scrollToSpy).not.toHaveBeenCalled();

      stickyTop = 2;
      resultsTop = -250;
      await user.click(screen.getByRole('button', { name: 'ទាំងអស់' }));
      expect(scrollToSpy).not.toHaveBeenCalled();

      stickyTop = 0;
      resultsTop = -250;
      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
        window.dispatchEvent(new Event('resize'));
      });
      expect(container.querySelector('[data-sticky]')).toHaveAttribute('data-sticky', 'false');

      await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
      expect(scrollToSpy).not.toHaveBeenCalled();
    } finally {
      rectSpy.mockRestore();
      scrollToSpy.mockRestore();
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
      if (originalScrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
      } else {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      }
    }
  });

  it('coordinates stacked --appbar-sticky-offset, enforces 44% combined budget, and updates via MutationObserver without recursion', async () => {
    const originalInnerHeight = window.innerHeight;
    let mockControlsHeight = 111.3;

    const getStickyEl = () => {
      let node: HTMLElement | null = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
      while (node && !node.hasAttribute('data-sticky')) {
        node = node.parentElement;
      }
      return node;
    };

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.hasAttribute('data-sticky')) {
          return {
            width: 375,
            height: mockControlsHeight,
            top: 0,
            left: 0,
            bottom: mockControlsHeight,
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
      document.documentElement.style.setProperty('--appbar-sticky-offset', '64.2px');

      const { unmount } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);
      const stickyEl = getStickyEl();
      expect(stickyEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe(
        '189px',
      );

      // Update --appbar-sticky-offset dynamically and confirm MutationObserver recalculates once without looping
      const setPropertySpy = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty');
      await act(async () => {
        document.documentElement.style.setProperty('--appbar-sticky-offset', '120px');
        await Promise.resolve();
        await Promise.resolve();
      });

      const menuOffsetCalls = setPropertySpy.mock.calls.filter(
        ([prop]) => prop === '--menu-sticky-offset',
      );
      expect(menuOffsetCalls).toHaveLength(1);
      expect(menuOffsetCalls[0][1]).toBe('244px');
      expect(stickyEl).toHaveAttribute('data-sticky', 'true');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe(
        '244px',
      );
      setPropertySpy.mockRestore();

      // Combined budget: controlsHeight (260) <= 34% (272), but appbarOffset (100) + controlsHeight (260) > 44% (352)
      await act(async () => {
        mockControlsHeight = 260;
        document.documentElement.style.setProperty('--appbar-sticky-offset', '100px');
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(stickyEl).toHaveAttribute('data-sticky', 'false');
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe(
        '112px',
      );

      unmount();
      expect(document.documentElement.style.getPropertyValue('--menu-sticky-offset')).toBe('');
    } finally {
      rectSpy.mockRestore();
      document.documentElement.style.removeProperty('--appbar-sticky-offset');
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
    }
  });

  it('restores vertical scroll on category switch cleanly below stacked appbar offset', async () => {
    const user = userEvent.setup();
    const originalInnerHeight = window.innerHeight;
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    let stickyTop = 72;
    const stickyHeight = 100;
    const resultsTop = -250;
    const mockScrollY = 600;

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.hasAttribute('data-sticky')) {
          return {
            width: 375,
            height: stickyHeight,
            top: stickyTop,
            left: 0,
            bottom: stickyTop + stickyHeight,
            right: 375,
            x: 0,
            y: stickyTop,
            toJSON: () => ({}),
          } as DOMRect;
        }
        if (this.hasAttribute('data-transition')) {
          return {
            width: 375,
            height: 1200,
            top: resultsTop,
            left: 0,
            bottom: resultsTop + 1200,
            right: 375,
            x: 0,
            y: resultsTop,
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
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        get: () => mockScrollY,
      });
      document.documentElement.style.setProperty('--appbar-sticky-offset', '72px');

      render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

      await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 166, behavior: 'auto' });

      // Shorter category shrinks section so sticky bar is pushed upward above pinnedTop; scroll target still clears pinnedBottom
      scrollToSpy.mockClear();
      stickyTop = 50;
      await user.click(screen.getByRole('button', { name: 'ប្រភេទទទេ' }));
      expect(scrollToSpy).toHaveBeenCalledTimes(1);
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 166, behavior: 'auto' });

      // Not yet pinned directly beneath appbar (stickyTop > 72 + 1)
      scrollToSpy.mockClear();
      stickyTop = 74;
      await user.click(screen.getByRole('button', { name: 'ម្ហូបបំពង' }));
      expect(scrollToSpy).not.toHaveBeenCalled();
    } finally {
      rectSpy.mockRestore();
      scrollToSpy.mockRestore();
      document.documentElement.style.removeProperty('--appbar-sticky-offset');
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
      if (originalScrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
      } else {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      }
    }
  });

  it('groups dishes under labeled category sections with h3 headings and Khmer counts in All and single-category views while omitting empty categories', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'មុខម្ហូបតាមប្រភេទ' }),
    ).toBeInTheDocument();

    const appetizersRegion = screen.getByRole('region', { name: 'ម្ហូបបំពង' });
    expect(
      within(appetizersRegion).getByRole('heading', { level: 3, name: 'ម្ហូបបំពង' }),
    ).toBeInTheDocument();
    expect(within(appetizersRegion).getByText(`${toKhmerDigits(3)} មុខ`)).toBeInTheDocument();
    expect(within(appetizersRegion).getByText('ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(within(appetizersRegion).getByText('គាវបំពង')).toBeInTheDocument();
    expect(within(appetizersRegion).getByText('ឆាមឹកម្រេច')).toBeInTheDocument();
    expect(within(appetizersRegion).queryByText('ស៊ុបក្ដាម')).not.toBeInTheDocument();
    expect(within(appetizersRegion).queryByRole('heading', { level: 4 })).not.toBeInTheDocument();

    const soupsRegion = screen.getByRole('region', { name: 'សម្ល និងស៊ុប' });
    expect(
      within(soupsRegion).getByRole('heading', { level: 3, name: 'សម្ល និងស៊ុប' }),
    ).toBeInTheDocument();
    expect(within(soupsRegion).getByText(`${toKhmerDigits(2)} មុខ`)).toBeInTheDocument();
    expect(within(soupsRegion).getByText('ស៊ុបក្ដាម')).toBeInTheDocument();
    expect(within(soupsRegion).getByText('តុងយ៉ាំបង្គា')).toBeInTheDocument();

    // Empty category is omitted from grouped sections under «ទាំងអស់».
    expect(screen.queryByRole('region', { name: 'ប្រភេទទទេ' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 3, name: 'ប្រភេទទទេ' }),
    ).not.toBeInTheDocument();

    // Single non-empty category keeps its section header cleanly.
    await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
    expect(screen.queryByRole('region', { name: 'ម្ហូបបំពង' })).not.toBeInTheDocument();
    const filteredSoupsRegion = screen.getByRole('region', { name: 'សម្ល និងស៊ុប' });
    expect(
      within(filteredSoupsRegion).getByRole('heading', { level: 3, name: 'សម្ល និងស៊ុប' }),
    ).toBeInTheDocument();
    expect(within(filteredSoupsRegion).getByText(`${toKhmerDigits(2)} មុខ`)).toBeInTheDocument();

    // Empty category shows empty state without category section headers.
    await user.click(screen.getByRole('button', { name: 'ប្រភេទទទេ' }));
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
    expect(screen.getByText('មិនមានម្ហូបក្នុងប្រភេទនេះ')).toBeInTheDocument();
  });

  it('applies cumulative EAGER_CARD_COUNT = 4 across grouped category sections and preserves surviving section/card DOM nodes while typing search', async () => {
    const user = userEvent.setup();
    const multiGroupCategories: Category[] = [
      { id: 'cat-1', name: 'ប្រភេទទី១', order: 1 },
      { id: 'cat-2', name: 'ប្រភេទទី២', order: 2 },
    ];
    const multiGroupDishes: Dish[] = [
      {
        id: 'd1',
        name: 'ម្ហូប ១',
        categoryId: 'cat-1',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូប ១',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'ម្ហូប ២',
        categoryId: 'cat-1',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូប ២',
        order: 3,
        isPublished: true,
      },
      {
        id: 'd3',
        name: 'តុងយ៉ាំ ១',
        categoryId: 'cat-2',
        image: '/images/fallback.webp',
        imageAlt: 'តុងយ៉ាំ ១',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd4',
        name: 'តុងយ៉ាំ ២',
        categoryId: 'cat-2',
        image: '/images/fallback.webp',
        imageAlt: 'តុងយ៉ាំ ២',
        order: 4,
        isPublished: true,
      },
      {
        id: 'd5',
        name: 'តុងយ៉ាំ ៣',
        categoryId: 'cat-2',
        image: '/images/fallback.webp',
        imageAlt: 'តុងយ៉ាំ ៣',
        order: 5,
        isPublished: true,
      },
      {
        id: 'd6',
        name: 'តុងយ៉ាំ ៤',
        categoryId: 'cat-2',
        image: '/images/fallback.webp',
        imageAlt: 'តុងយ៉ាំ ៤',
        order: 6,
        isPublished: true,
      },
    ];

    const { container } = render(
      <MenuSection categories={multiGroupCategories} dishes={multiGroupDishes} />,
    );

    const images = screen.getAllByRole('img');
    expect(images.map((img) => img.getAttribute('alt'))).toEqual([
      'ម្ហូប ១',
      'ម្ហូប ២',
      'តុងយ៉ាំ ១',
      'តុងយ៉ាំ ២',
      'តុងយ៉ាំ ៣',
      'តុងយ៉ាំ ៤',
    ]);
    expect(images[0]).toHaveAttribute('loading', 'eager');
    expect(images[1]).toHaveAttribute('loading', 'eager');
    expect(images[2]).toHaveAttribute('loading', 'eager');
    expect(images[3]).toHaveAttribute('loading', 'eager');
    expect(images[4]).toHaveAttribute('loading', 'lazy');
    expect(images[5]).toHaveAttribute('loading', 'lazy');

    const initialCat2Section = screen.getByRole('region', { name: 'ប្រភេទទី២' });
    const initialDish3Card = screen.getByText('តុងយ៉ាំ ១').closest('article');
    const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });

    // Typing non-empty query narrows to cat-2 only, removes cat-1, and keeps cat-2 + DishCard DOM intact without enter transition.
    await user.type(searchInput, 'តុង');
    expect(container.querySelector('[data-transition]')).toHaveAttribute('data-transition', 'idle');
    expect(screen.queryByRole('region', { name: 'ប្រភេទទី១' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'ប្រភេទទី២' })).toBe(initialCat2Section);
    expect(screen.getByText('តុងយ៉ាំ ១').closest('article')).toBe(initialDish3Card);
    expect(within(initialCat2Section).getByText(`${toKhmerDigits(4)} មុខ`)).toBeInTheDocument();
  });

  it('renders all 8 seeded categories with section headers, Khmer counts, and zero prices', () => {
    const sortedCategories = getPublishedCategories(CATEGORIES);
    const publishedDishes = getPublishedDishes(DISHES);

    const { container } = render(
      <MenuSection categories={CATEGORIES} dishes={DISHES} />,
    );

    const categoryHeadings = screen.getAllByRole('heading', { level: 3 });
    expect(categoryHeadings.map((h) => h.textContent)).toEqual(
      sortedCategories.map((c) => c.name),
    );

    for (const category of sortedCategories) {
      const expectedCount = publishedDishes.filter((d) => d.categoryId === category.id).length;
      const region = screen.getByRole('region', { name: category.name });
      expect(
        within(region).getByText(`${toKhmerDigits(expectedCount)} មុខ`),
      ).toBeInTheDocument();
      const iconSvg = region.querySelector('svg[data-category-icon]');
      expect(iconSvg).toHaveAttribute('data-category-icon', category.id);
      expect(iconSvg).toHaveAttribute('aria-hidden', 'true');
    }

    expect(container.textContent).not.toMatch(/\$|៛|USD|KHR/);
  });

  it('registers passive scroll/resize listeners only in All with results, throttles via rAF, and cleans up pending rAF', async () => {
    const user = userEvent.setup();
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    let nextRafId = 100;
    const rafCallbacks = new Map<number, FrameRequestCallback>();
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => {
        nextRafId += 1;
        rafCallbacks.set(nextRafId, callback);
        return nextRafId;
      });
    const cancelRafSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation((id: number) => {
        rafCallbacks.delete(id);
      });

    try {
      const { unmount } = render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

      const scrollAddCalls = addSpy.mock.calls.filter(([type]) => type === 'scroll');
      const resizeAddCalls = addSpy.mock.calls.filter(([type]) => type === 'resize');
      expect(scrollAddCalls).toHaveLength(1);
      expect(scrollAddCalls[0][2]).toEqual({ passive: true });
      // Two resize listeners exist: sticky observer + scroll-spy; the scroll-spy one uses { passive: true }
      expect(resizeAddCalls.some(([, , opts]) => (opts as AddEventListenerOptions)?.passive === true)).toBe(
        true,
      );

      // Multiple scroll events within a single frame queue only one rAF callback
      act(() => {
        window.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('scroll'));
      });
      expect(rafSpy).toHaveBeenCalledTimes(1);
      const pendingRafId = rafSpy.mock.results[0].value as number;

      // Switching to a single category removes scroll listener and cancels pending rAF
      await user.click(screen.getByRole('button', { name: 'សម្ល និងស៊ុប' }));
      expect(cancelRafSpy).toHaveBeenCalledWith(pendingRafId);
      expect(removeSpy.mock.calls.some(([type]) => type === 'scroll')).toBe(true);

      addSpy.mockClear();
      removeSpy.mockClear();

      // Returning to All re-registers listeners, and empty search removes them again
      await user.click(screen.getByRole('button', { name: 'ទាំងអស់' }));
      expect(addSpy.mock.calls.filter(([type]) => type === 'scroll')).toHaveLength(1);

      await user.type(screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' }), 'គ្មាន');
      expect(removeSpy.mock.calls.some(([type]) => type === 'scroll')).toBe(true);

      await user.click(
        within(screen.getByRole('status')).getByRole('button', { name: 'សម្អាតការស្វែងរក' }),
      );
      unmount();
      expect(removeSpy.mock.calls.filter(([type]) => type === 'scroll').length).toBeGreaterThanOrEqual(2);
    } finally {
      addSpy.mockRestore();
      removeSpy.mockRestore();
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
    }
  });

  it('tracks scroll-spy down/up, activates bottom trailing category, resets on filter/empty search, and scrolls cleanly on All re-click without remounting cards', async () => {
    const user = userEvent.setup();
    const scrollCategories: Category[] = [
      { id: 'appetizers', name: 'ម្ហូបបំពង', order: 1 },
      { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
      { id: 'desserts', name: 'បង្អែម', order: 3 },
    ];
    const scrollDishes: Dish[] = [
      ...TEST_DISHES,
      {
        id: 'dish-6',
        name: 'បង្អែមលតស្វិត',
        categoryId: 'desserts',
        image: '/images/dishes/desserts-480.webp',
        imageAlt: 'បង្អែមលតស្វិត',
        order: 7,
        isPublished: true,
      },
    ];

    const originalInnerHeight = window.innerHeight;
    const originalScrollYDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const originalScrollHeightDescriptor = Object.getOwnPropertyDescriptor(
      document.documentElement,
      'scrollHeight',
    );
    const originalMatchMedia = window.matchMedia;
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    let mockScrollY = 0;
    const mockScrollHeight = 2400;
    const stickyHeight = 100;
    let headingTop = 420;
    let resultsTop = 560;
    let sectionTops: Record<string, { top: number; height: number }> = {
      ម្ហូបបំពង: { top: 560, height: 600 },
      'សម្ល និងស៊ុប': { top: 1184, height: 600 },
      បង្អែម: { top: 1808, height: 180 },
    };

    const rafCallbacks: FrameRequestCallback[] = [];
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const rectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.hasAttribute('data-sticky')) {
          return {
            width: 375,
            height: stickyHeight,
            top: 72,
            left: 0,
            bottom: 72 + stickyHeight,
            right: 375,
            x: 0,
            y: 72,
            toJSON: () => ({}),
          } as DOMRect;
        }
        if (this.hasAttribute('data-transition')) {
          return {
            width: 375,
            height: 1200,
            top: resultsTop,
            left: 0,
            bottom: resultsTop + 1200,
            right: 375,
            x: 0,
            y: resultsTop,
            toJSON: () => ({}),
          } as DOMRect;
        }
        if (this.id === 'menu-section-heading') {
          return {
            width: 375,
            height: 32,
            top: headingTop,
            left: 0,
            bottom: headingTop + 32,
            right: 375,
            x: 0,
            y: headingTop,
            toJSON: () => ({}),
          } as DOMRect;
        }
        if (this.tagName === 'SECTION') {
          const labelId = this.getAttribute('aria-labelledby');
          const title = labelId ? document.getElementById(labelId)?.textContent ?? '' : '';
          const entry = sectionTops[title];
          if (entry) {
            return {
              width: 375,
              height: entry.height,
              top: entry.top,
              left: 0,
              bottom: entry.top + entry.height,
              right: 375,
              x: 0,
              y: entry.top,
              toJSON: () => ({}),
            } as DOMRect;
          }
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

    const flushScroll = () => {
      act(() => {
        window.dispatchEvent(new Event('scroll'));
        while (rafCallbacks.length > 0) {
          const cb = rafCallbacks.shift()!;
          cb(performance.now());
        }
      });
    };

    try {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        get: () => mockScrollY,
      });
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        configurable: true,
        get: () => mockScrollHeight,
      });
      document.documentElement.style.setProperty('--appbar-sticky-offset', '72px');
      window.matchMedia = vi.fn().mockReturnValue({ matches: false } as MediaQueryList);

      const { container } = render(
        <MenuSection categories={scrollCategories} dishes={scrollDishes} />,
      );

      const allChip = screen.getByRole('button', { name: 'ទាំងអស់' });
      const appetizersChip = screen.getByRole('button', { name: 'ម្ហូបបំពង' });
      const soupsChip = screen.getByRole('button', { name: 'សម្ល និងស៊ុប' });
      const dessertsChip = screen.getByRole('button', { name: 'បង្អែម' });
      const initialWrapper = container.querySelector('[data-transition]');
      const initialFirstCard = screen.getByText('ប្រហិតស្រួយ').closest('article');
      expect(initialFirstCard).not.toBeNull();

      // At scrollY = 0 (Packages / heading visible above activationY = 72 + 100 + 32 = 204): null
      expect(allChip).toHaveAttribute('aria-pressed', 'true');
      expect(allChip).not.toHaveAttribute('data-filter-subdued');
      expect(appetizersChip).not.toHaveAttribute('data-scroll-active');

      // Step down into appetizers (top 190 <= 204)
      mockScrollY = 400;
      headingTop = -40;
      sectionTops = {
        ម្ហូបបំពង: { top: 190, height: 600 },
        'សម្ល និងស៊ុប': { top: 814, height: 600 },
        បង្អែម: { top: 1438, height: 180 },
      };
      flushScroll();

      expect(allChip).toHaveAttribute('aria-pressed', 'true');
      expect(allChip).toHaveAttribute('data-filter-subdued', 'true');
      expect(appetizersChip).toHaveAttribute('data-scroll-active', 'true');
      expect(appetizersChip).toHaveAttribute('aria-current', 'location');
      expect(container.querySelector('[data-transition]')).toBe(initialWrapper);
      expect(screen.getByText('ប្រហិតស្រួយ').closest('article')).toBe(initialFirstCard);

      // Step down into soups
      mockScrollY = 1000;
      headingTop = -640;
      sectionTops = {
        ម្ហូបបំពង: { top: -410, height: 600 },
        'សម្ល និងស៊ុប': { top: 195, height: 600 },
        បង្អែម: { top: 819, height: 180 },
      };
      flushScroll();

      expect(appetizersChip).not.toHaveAttribute('data-scroll-active');
      expect(soupsChip).toHaveAttribute('data-scroll-active', 'true');
      expect(soupsChip).toHaveAttribute('aria-current', 'location');
      expect(screen.getByText('ប្រហិតស្រួយ').closest('article')).toBe(initialFirstCard);

      // Reach bottom of document: short trailing បង្អែម activates cleanly
      mockScrollY = 1600;
      headingTop = -1240;
      sectionTops = {
        ម្ហូបបំពង: { top: -1010, height: 600 },
        'សម្ល និងស៊ុប': { top: -386, height: 400 },
        បង្អែម: { top: 480, height: 180 },
      };
      flushScroll();

      expect(soupsChip).not.toHaveAttribute('data-scroll-active');
      expect(dessertsChip).toHaveAttribute('data-scroll-active', 'true');
      expect(dessertsChip).toHaveAttribute('aria-current', 'location');

      // Step back up to soups
      mockScrollY = 1000;
      headingTop = -640;
      sectionTops = {
        ម្ហូបបំពង: { top: -410, height: 600 },
        'សម្ល និងស៊ុប': { top: 195, height: 600 },
        បង្អែម: { top: 819, height: 180 },
      };
      flushScroll();
      expect(soupsChip).toHaveAttribute('data-scroll-active', 'true');
      expect(dessertsChip).not.toHaveAttribute('data-scroll-active');

      // Clicking ទាំងអស់ while scrolled down scrolls back to #menu-section-heading without remounting DishCards
      scrollToSpy.mockClear();
      await user.click(allChip);
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: Math.max(0, Math.round(1000 + -640 - (72 + 12))),
        behavior: 'smooth',
      });
      expect(container.querySelector('[data-transition]')).toBe(initialWrapper);
      expect(screen.getByText('ប្រហិតស្រួយ').closest('article')).toBe(initialFirstCard);

      // Reduced motion uses behavior: 'auto'
      scrollToSpy.mockClear();
      window.matchMedia = vi.fn().mockReturnValue({ matches: true } as MediaQueryList);
      await user.click(allChip);
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: 276,
        behavior: 'auto',
      });

      // Empty search resets scroll-spy attributes
      const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
      await user.type(searchInput, 'គ្មាន');
      expect(allChip).not.toHaveAttribute('data-filter-subdued');
      expect(soupsChip).not.toHaveAttribute('data-scroll-active');

      await user.click(
        within(screen.getByRole('status')).getByRole('button', { name: 'សម្អាតការស្វែងរក' }),
      );
      expect(soupsChip).toHaveAttribute('data-scroll-active', 'true');

      // Static mode (!isStickyEnabled when viewportHeight <= 480) uses appbarOffset + 48
      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 400 });
        sectionTops = {
          ម្ហូបបំពង: { top: -300, height: 410 },
          'សម្ល និងស៊ុប': { top: 135, height: 600 },
          បង្អែម: { top: 759, height: 180 },
        };
        window.dispatchEvent(new Event('resize'));
      });
      // activationY = 72 + 48 = 120; soups top (135) > 120 so appetizers activates instead of soups
      expect(appetizersChip).toHaveAttribute('data-scroll-active', 'true');
      expect(soupsChip).not.toHaveAttribute('data-scroll-active');

      // Single-category filter resets scroll-spy and preserves T026 restoration when returning to All
      act(() => {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
        window.dispatchEvent(new Event('resize'));
      });
      scrollToSpy.mockClear();
      await user.click(appetizersChip);
      expect(allChip).not.toHaveAttribute('data-filter-subdued');
      expect(appetizersChip).toHaveAttribute('aria-pressed', 'true');
      expect(appetizersChip).not.toHaveAttribute('data-scroll-active');

      // T026 restoration when switching from single category back to All when scrolled deep
      resultsTop = -250;
      scrollToSpy.mockClear();
      await user.click(allChip);
      expect(scrollToSpy).toHaveBeenCalledWith({
        top: Math.max(0, Math.round(mockScrollY + -250 - (72 + stickyHeight) - 12)),
        behavior: 'auto',
      });
    } finally {
      rectSpy.mockRestore();
      scrollToSpy.mockRestore();
      rafSpy.mockRestore();
      cancelRafSpy.mockRestore();
      window.matchMedia = originalMatchMedia;
      document.documentElement.style.removeProperty('--appbar-sticky-offset');
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalInnerHeight });
      if (originalScrollYDescriptor) {
        Object.defineProperty(window, 'scrollY', originalScrollYDescriptor);
      } else {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
      }
      if (originalScrollHeightDescriptor) {
        Object.defineProperty(document.documentElement, 'scrollHeight', originalScrollHeightDescriptor);
      }
    }
  });
});
