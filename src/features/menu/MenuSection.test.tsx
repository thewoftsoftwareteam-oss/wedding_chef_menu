import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import type { Category, Dish } from '../../types/menu';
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
    name: 'ស៊ុបក្តាម',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    image960: '/images/dishes/soups-960.webp',
    imageAlt: 'ស៊ុបក្តាម',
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
    name: 'តុងយ៉ាំបង្គារ',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    image960: '/images/dishes/soups-960.webp',
    imageAlt: 'តុងយ៉ាំបង្គារ',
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
    expect(screen.getByText('តុងយ៉ាំបង្គារ')).toBeInTheDocument();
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
    expect(screen.getByText('ស៊ុបក្តាម')).toBeInTheDocument();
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

  it('renders the 8 categories in order, shows seeded rice/desserts/sides dishes, and keeps 175-8 hidden', async () => {
    const user = userEvent.setup();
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
    expect(chipLabels).toEqual([
      'ទាំងអស់',
      'អាហារសាមគ្គី',
      'ញាំ និងភ្លា',
      'ម្ហូបឆា',
      'ម្ហូបពិសេស និងដុត/ចំហុយ',
      'សម្ល និងស៊ុប',
      'ម្ហូបបន្ថែម និងនំ',
      'បាយស បាយឆា',
      'បង្អែម',
    ]);

    expect(screen.getByText('98 មុខ')).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();
    expect(screen.queryByText('យ៉ព៣')).not.toBeInTheDocument();
    expect(screen.queryByText('ចបំពង')).not.toBeInTheDocument();
    expect(screen.queryByText('ឆាបិស្លឹក')).not.toBeInTheDocument();
    expect(screen.queryByText('ប្តូរព្រៃបង្គារ សាច់មាន់')).not.toBeInTheDocument();
    expect(screen.queryByText('ញាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក')).not.toBeInTheDocument();
    expect(screen.queryByText('អាម៉ុកក្នុងដួង')).not.toBeInTheDocument();
    expect(screen.queryByText('សម្លរឈន់ឆាយ')).not.toBeInTheDocument();
    expect(screen.queryByText('ស្ងោរជ្រក់បង្កង់')).not.toBeInTheDocument();
    expect(screen.queryByText('ហ៊ូគឹង')).not.toBeInTheDocument();
    expect(screen.queryByText('ក្រូចអាំង')).not.toBeInTheDocument();
    expect(screen.queryByText('ត្រីបឹងកញ្ជែត')).not.toBeInTheDocument();
    expect(screen.queryByText('បង្កងខ្ទិះនំប៉័ង')).not.toBeInTheDocument();

    expect(screen.getByText('ញ៉ាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក')).toBeInTheDocument();
    expect(screen.getByText('ចែយ៉ពពា')).toBeInTheDocument();
    expect(screen.getAllByText('ចាបបំពង')).toHaveLength(1);
    expect(screen.getByText('ឆាបិស្ទឹក')).toBeInTheDocument();
    expect(screen.getByText('អាម៉ុកក្នុងដូង')).toBeInTheDocument();
    expect(screen.getByText('ស្ងោរឈន់ឆាយ')).toBeInTheDocument();
    expect(screen.getByText('ស្ងោរជ្រក់បង្កង')).toBeInTheDocument();
    expect(screen.getByText('ម្ជូរព្រៃបង្គារ សាច់មាន់')).toBeInTheDocument();
    expect(screen.getByText('ហ៊ួគឹង')).toBeInTheDocument();
    expect(screen.getByText('គ្រួចអាំង')).toBeInTheDocument();
    expect(screen.getByText('ត្រីបឹងកញ្ឆែត')).toBeInTheDocument();
    expect(screen.getByText('គ្រាប់ចន្ទី')).toBeInTheDocument();
    expect(screen.getByText('មហាសម្បត្តិទាំង៥')).toBeInTheDocument();
    expect(screen.getByText('បាយហាយណាំ')).toBeInTheDocument();
    expect(screen.getByText('គ្រួចបំពង')).toBeInTheDocument();
    expect(screen.getByText('តុងយ៉ាំសាច់មាន់')).toBeInTheDocument();
    expect(screen.getByText('ត្រីចំហុយ')).toBeInTheDocument();
    expect(screen.getByText('មាន់រ៉ូទី')).toBeInTheDocument();
    expect(screen.getByText('យ៉ាហនសាច់ត្រី')).toBeInTheDocument();
    expect(screen.getByText('ស៊ុបបៅហឺ')).toBeInTheDocument();
    expect(screen.getByText('យ៉ាហនសាច់គោ')).toBeInTheDocument();

    const placeholderDishNames = [
      'ទាខៃ',
      'ភ្លាបង្គា',
      'បង្អែមលោតឆិត',
      'បានគាត់ត្រ',
    ];
    for (const dishName of placeholderDishNames) {
      const cardImg = screen.getByAltText(dishName);
      expect(cardImg).toHaveAttribute('src', '/images/fallback.webp');
      expect(cardImg).not.toHaveAttribute('srcset');

      await user.click(
        screen.getByRole('button', {
          name: `មើលរូប និងព័ត៌មាន ${dishName}`,
        }),
      );
      const dialog = screen.getByRole('dialog');
      const dialogImg = within(dialog).getByRole('img');
      expect(dialogImg).toHaveAttribute('src', '/images/fallback.webp');
      expect(dialogImg).not.toHaveAttribute('srcset');
      await user.click(within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' }));
    }

    const photographedSamples = [
      { id: 'dish-01', name: 'ប្រហិតស្រួយ' },
      { id: 'dish-06', name: 'ញាំមីសួរ' },
      { id: 'dish-12', name: 'ចាបបំពង' },
      { id: 'dish-18', name: 'ឆ្អឹងជំនីឆាជូរ' },
      { id: 'dish-28', name: 'មាន់ទឹម' },
      { id: 'dish-29', name: 'អាម៉ុកក្នុងដូង' },
      { id: 'dish-34', name: 'ឆាមឹកម្រេច' },
      { id: 'dish-49', name: 'ស្ងោរជ្រក់បង្គារ' },
      { id: 'dish-56', name: 'ម្ជូរស្លឹកត្រមូង ទា មាន់' },
      { id: 'dish-62', name: 'ម្ជូរព្រៃសៀមរាប' },
      { id: 'dish-64', name: 'គ្រួចអាំង' },
      { id: 'dish-66', name: 'ភ្លាក្រៅអង្គការ' },
      { id: 'dish-68', name: 'ត្រីបឹងកញ្ឆែត' },
      { id: 'dish-73', name: 'ទាអាំង' },
      { id: 'dish-79', name: 'ខបង្គារនំប៉័ង' },
      { id: 'dish-81', name: 'សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ' },
      { id: 'dish-94', name: 'គ្រួចបំពង' },
      { id: 'dish-95', name: 'តុងយ៉ាំសាច់មាន់' },
      { id: 'dish-99', name: 'ស៊ុបបៅហឺ' },
      { id: 'dish-100', name: 'យ៉ាហនសាច់គោ' },
    ];
    for (const sample of photographedSamples) {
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

    await user.click(within(categoryNav).getByRole('button', { name: 'បាយស បាយឆា' }));
    expect(screen.getByText('2 មុខ')).toBeInTheDocument();
    expect(screen.getByText('បាយស + បាយឆា')).toBeInTheDocument();
    expect(screen.getByText('បាយហាយណាំ')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'បង្អែម' }));
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('បង្អែមលោតឆិត')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'អាហារសាមគ្គី' }));
    expect(screen.getByText('ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(screen.getByText('គ្រឿងក្លែមសាមគ្គី')).toBeInTheDocument();
    expect(screen.getByText('ហ៊ួគឹង')).toBeInTheDocument();
    expect(screen.getByText('គ្រាប់ចន្ទី')).toBeInTheDocument();
    expect(screen.getByText('មហាសម្បត្តិទាំង៥')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'ម្ហូបបន្ថែម និងនំ' }));
    expect(screen.getByText('5 មុខ')).toBeInTheDocument();
    expect(screen.getByText('ខគោនំប៉័ង')).toBeInTheDocument();
    expect(screen.getByText('បានគាត់ត្រ')).toBeInTheDocument();
    expect(screen.getByText('ខ្ទី')).toBeInTheDocument();
    expect(screen.getByText('រ៉ូទី')).toBeInTheDocument();
    expect(screen.getByText('ខបង្គារនំប៉័ង')).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();
  });

  it('filters dishes via SearchInput with CategoryFilter, handles empty search state, and restores input focus on clear', async () => {
    const user = userEvent.setup();
    render(<MenuSection categories={TEST_CATEGORIES} dishes={TEST_DISHES} />);

    const searchInput = screen.getByRole('searchbox', { name: 'ស្វែងរកតាមឈ្មោះម្ហូប' });
    await user.type(searchInput, 'បង្គារ');
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('តុងយ៉ាំបង្គារ')).toBeInTheDocument();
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
    expect(screen.getByText('ស៊ុបក្តាម')).toBeInTheDocument();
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
});
