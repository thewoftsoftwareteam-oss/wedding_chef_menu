import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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

    expect(screen.getByText('82 មុខ')).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'បាយស បាយឆា' }));
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('បាយស + បាយឆា')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'បង្អែម' }));
    expect(screen.getByText('1 មុខ')).toBeInTheDocument();
    expect(screen.getByText('បង្អែមលោតឆិត')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'អាហារសាមគ្គី' }));
    expect(screen.getByText('ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(screen.getByText('គ្រឿងក្លែមសាមគ្គី')).toBeInTheDocument();

    await user.click(within(categoryNav).getByRole('button', { name: 'ម្ហូបបន្ថែម និងនំ' }));
    expect(screen.getByText('5 មុខ')).toBeInTheDocument();
    expect(screen.getByText('ខគោនំប៉័ង')).toBeInTheDocument();
    expect(screen.getByText('បានគាត់ត្រ')).toBeInTheDocument();
    expect(screen.getByText('ខ្ទី')).toBeInTheDocument();
    expect(screen.getByText('រ៉ូទី')).toBeInTheDocument();
    expect(screen.getByText('បង្កងខ្ទិះនំប៉័ង')).toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();
  });
});
