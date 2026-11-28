import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import { PackagesSection } from './PackagesSection';

const TEST_CATEGORIES: Category[] = [
  { id: 'appetizers', name: 'ម្ហូបបំពង និងគ្រឿងក្លែម', order: 1 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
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
  },
  {
    id: 'dish-2',
    name: 'តុងយ៉ាំបង្គារ',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    image960: '/images/dishes/soups-960.webp',
    imageAlt: 'តុងយ៉ាំបង្គារ',
    order: 2,
    isPublished: true,
  },
  {
    id: 'dish-hidden',
    name: '175-8',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    imageAlt: '175-8',
    order: 3,
    isPublished: false,
  },
];

const TEST_PACKAGES: WeddingPackage[] = [
  {
    id: 'pkg-1',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    description: 'ឈុតម្ហូបពេញនិយមសម្រាប់តុភ្ញៀវ',
    image: '/images/packages/traditional-480.webp',
    image960: '/images/packages/traditional-960.webp',
    imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
    dishIds: ['dish-1', 'dish-2', 'dish-hidden'],
    order: 1,
    isPublished: true,
  },
  {
    id: 'pkg-2',
    name: 'កញ្ចប់ពិសេស',
    image: '/images/packages/special-480.webp',
    image960: '/images/packages/special-960.webp',
    imageAlt: 'កញ្ចប់ពិសេស',
    dishIds: ['dish-2'],
    order: 2,
    isPublished: true,
  },
  {
    id: 'pkg-draft',
    name: 'កញ្ចប់មិនទាន់ផ្សាយ',
    image: '/images/packages/family-480.webp',
    imageAlt: 'កញ្ចប់មិនទាន់ផ្សាយ',
    dishIds: ['dish-1'],
    order: 3,
    isPublished: false,
  },
];

describe('PackagesSection', () => {
  it('renders published packages in order with resolved published dishes and proper headings', () => {
    render(
      <PackagesSection
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        packages={TEST_PACKAGES}
      />,
    );

    expect(screen.getByRole('heading', { name: 'កញ្ចប់ម្ហូបរោងការ' })).toBeInTheDocument();
    expect(screen.getByText('២ កញ្ចប់')).toBeInTheDocument();

    const traditionalHeading = screen.getByRole('heading', {
      level: 3,
      name: 'កញ្ចប់មង្គលការប្រពៃណី',
    });
    expect(traditionalHeading.closest('button')).toBeNull();
    expect(screen.queryByText('កញ្ចប់មិនទាន់ផ្សាយ')).not.toBeInTheDocument();
    expect(screen.queryByText('175-8')).not.toBeInTheDocument();

    expect(screen.getByText('២ មុខ')).toBeInTheDocument();
    expect(screen.getByText('១ មុខ')).toBeInTheDocument();
    expect(screen.getByText('ប្រហិតស្រួយ')).toBeInTheDocument();

    const pkgImg = screen.getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    expect(pkgImg).toHaveAttribute('loading', 'eager');
    expect(pkgImg).toHaveAttribute('srcset');
  });

  it('displays empty state when no published packages exist', () => {
    render(
      <PackagesSection
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        packages={TEST_PACKAGES.filter((pkg) => !pkg.isPublished)}
      />,
    );

    expect(screen.getByText('០ កញ្ចប់')).toBeInTheDocument();
    expect(screen.getByText('មិនទាន់មានកញ្ចប់ម្ហូបសម្រាប់បង្ហាញ')).toBeInTheDocument();
  });

  it('opens PackageDialog with resolved dishes/categories, traps Tab, closes cleanly, and restores focus', async () => {
    const user = userEvent.setup();
    render(
      <PackagesSection
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        packages={TEST_PACKAGES}
      />,
    );

    const triggerButton = screen.getByRole('button', {
      name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការប្រពៃណី',
    });
    await user.click(triggerButton);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    const titleHeading = within(dialog).getByRole('heading', {
      name: 'កញ្ចប់មង្គលការប្រពៃណី',
    });
    expect(titleHeading).toBeInTheDocument();
    expect(within(dialog).getByText('២ មុខម្ហូប')).toBeInTheDocument();
    expect(within(dialog).getByText('ឈុតម្ហូបពេញនិយមសម្រាប់តុភ្ញៀវ')).toBeInTheDocument();
    expect(within(dialog).getByText('១. ប្រហិតស្រួយ')).toBeInTheDocument();
    expect(within(dialog).getByText('ម្ហូបបំពង និងគ្រឿងក្លែម')).toBeInTheDocument();
    expect(within(dialog).getByText('២. តុងយ៉ាំបង្គារ')).toBeInTheDocument();
    expect(within(dialog).getByText('សម្ល និងស៊ុប')).toBeInTheDocument();

    const heroImg = within(dialog).getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    expect(heroImg).toHaveAttribute('src', '/images/packages/traditional-960.webp');

    const closeButton = within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' });
    expect(closeButton).toHaveFocus();

    await user.click(titleHeading);
    await user.tab();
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
    const backdrop = screen.getByRole('dialog').parentElement;
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(triggerButton).toHaveFocus();
  });

  it('swaps broken package card, dialog hero, and dish thumbnail images to fallbackImage without looping', async () => {
    const user = userEvent.setup();
    render(
      <PackagesSection
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        packages={TEST_PACKAGES}
        fallbackImage="/images/fallback.webp"
      />,
    );

    const cardImg = screen.getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    fireEvent.error(cardImg);
    expect(cardImg).toHaveAttribute('src', '/images/fallback.webp');
    expect(cardImg).not.toHaveAttribute('srcset');
    fireEvent.error(cardImg);
    expect(cardImg).toHaveAttribute('src', '/images/fallback.webp');

    await user.click(
      screen.getByRole('button', { name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការប្រពៃណី' }),
    );
    const dialog = screen.getByRole('dialog');
    const dialogHero = within(dialog).getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    const thumbImg = within(dialog).getByAltText('ប្រហិតស្រួយ');

    fireEvent.error(dialogHero);
    expect(dialogHero).toHaveAttribute('src', '/images/fallback.webp');
    expect(dialogHero).not.toHaveAttribute('srcset');

    fireEvent.error(thumbImg);
    expect(thumbImg).toHaveAttribute('src', '/images/fallback.webp');
  });
});
