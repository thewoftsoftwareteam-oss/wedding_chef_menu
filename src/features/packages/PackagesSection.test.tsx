import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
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

  it('renders seeded pkg-traditional with ៨ មុខ and all 8 confirmed dishes in order across card and dialog', async () => {
    const user = userEvent.setup();
    render(
      <PackagesSection
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        fallbackImage="/images/fallback.webp"
      />,
    );

    const expectedDishes = [
      'គ្រឿងក្លែមសាមគ្គី',
      'ញាំបង្គារជើងមាន់',
      'ខបង្គារនំប៉័ង',
      'ឆាចំរុះ (ផ្សិត, ពោត, មឹក, បង្គារ)',
      'ត្រីតុកែចំហុយទឹកស៊ីអ៉ីវ',
      'សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ',
      'បាយស + បាយឆា',
      'បង្អែមលោតឆិត',
    ];
    const khmerNumbers = ['១', '២', '៣', '៤', '៥', '៦', '៧', '៨'];

    for (const pkgName of ['កញ្ចប់មង្គលការប្រពៃណី', 'កញ្ចប់មង្គលការពិសេស', 'កញ្ចប់ជប់លៀងគ្រួសារ']) {
      const cardImg = screen.getByAltText(pkgName);
      expect(cardImg).toHaveAttribute('src', '/images/fallback.webp');
      expect(cardImg).not.toHaveAttribute('srcset');
    }

    const traditionalList = screen.getByRole('list', {
      name: 'មុខម្ហូបក្នុង កញ្ចប់មង្គលការប្រពៃណី',
    });
    const traditionalCard = traditionalList.closest('article');
    expect(traditionalCard).not.toBeNull();
    expect(within(traditionalCard!).getByText('៨ មុខ')).toBeInTheDocument();

    const cardItems = within(traditionalList).getAllByRole('listitem');
    expect(cardItems.map((item) => item.textContent)).toEqual(
      expectedDishes.map((name, index) => `${khmerNumbers[index]}.${name}`),
    );

    await user.click(
      screen.getByRole('button', { name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការប្រពៃណី' }),
    );
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('៨ មុខម្ហូប')).toBeInTheDocument();

    const dialogHero = within(dialog).getByAltText('កញ្ចប់មង្គលការប្រពៃណី');
    expect(dialogHero).toHaveAttribute('src', '/images/fallback.webp');
    expect(dialogHero).not.toHaveAttribute('srcset');

    const dialogList = within(dialog).getByRole('list');
    const dialogItems = within(dialogList).getAllByRole('listitem');
    expect(dialogItems).toHaveLength(8);
    const traditionalThumbMap = new Map<string, string>([
      ['គ្រឿងក្លែមសាមគ្គី', '/images/dishes/dish-02-480.webp'],
      ['ខបង្គារនំប៉័ង', '/images/dishes/dish-79-480.webp'],
      ['ឆាចំរុះ (ផ្សិត, ពោត, មឹក, បង្គារ)', '/images/dishes/dish-24-480.webp'],
      ['សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ', '/images/dishes/dish-81-480.webp'],
      ['បាយស + បាយឆា', '/images/dishes/dish-82-480.webp'],
    ]);
    expectedDishes.forEach((name, index) => {
      expect(
        within(dialogItems[index]).getByText(`${khmerNumbers[index]}. ${name}`),
      ).toBeInTheDocument();
      const thumbImg = within(dialogItems[index]).getByRole('img');
      const uniqueSrc = traditionalThumbMap.get(name);
      if (uniqueSrc) {
        expect(thumbImg).toHaveAttribute('src', uniqueSrc);
      } else {
        expect(thumbImg).toHaveAttribute('src', '/images/fallback.webp');
        expect(thumbImg).not.toHaveAttribute('srcset');
      }
    });
    expect(within(dialog).getByText('បាយស បាយឆា')).toBeInTheDocument();
    expect(within(dialog).getByText('បង្អែម')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' }));
    await user.click(
      screen.getByRole('button', { name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការពិសេស' }),
    );
    const specialDialog = screen.getByRole('dialog');
    expect(within(specialDialog).getByAltText('គាវបំពង')).toHaveAttribute(
      'src',
      '/images/dishes/dish-09-480.webp',
    );
    expect(within(specialDialog).getByAltText('ភ្លាបង្គា')).toHaveAttribute(
      'src',
      '/images/fallback.webp',
    );
    expect(within(specialDialog).getByAltText('ត្រីក្រហមចំហុយ')).toHaveAttribute(
      'src',
      '/images/dishes/dish-44-480.webp',
    );
    expect(within(specialDialog).getByAltText('បង្គារសាំងហ្គាពួ')).toHaveAttribute(
      'src',
      '/images/dishes/dish-20-480.webp',
    );
    expect(within(specialDialog).getByAltText('ឆ្អឹងជំនីបំពងជូរអែម')).toHaveAttribute(
      'src',
      '/images/dishes/dish-17-480.webp',
    );
    expect(within(specialDialog).getByAltText('ទាអាំង')).toHaveAttribute(
      'src',
      '/images/dishes/dish-73-480.webp',
    );
    expect(within(specialDialog).getByAltText('តុងយ៉ាំបង្កង')).toHaveAttribute(
      'src',
      '/images/dishes/dish-53-480.webp',
    );
  });

  it('synchronizes package selection across PackageCard and PackageDialog without nested buttons and emits aria-live announcements', async () => {
    const user = userEvent.setup();

    function Harness() {
      const [selected, setSelected] = useState<string[]>([]);
      const selectedSet = new Set(selected);
      const handleToggle = (packageId: string) => {
        setSelected((current) =>
          current.includes(packageId)
            ? current.filter((id) => id !== packageId)
            : [...current, packageId],
        );
      };

      return (
        <PackagesSection
          categories={TEST_CATEGORIES}
          dishes={TEST_DISHES}
          packages={TEST_PACKAGES}
          selectedPackageIds={selectedSet}
          onTogglePackage={handleToggle}
        />
      );
    }

    const { container } = render(<Harness />);
    expect(container.querySelectorAll('article button button')).toHaveLength(0);

    const selectBtn = screen.getByRole('button', {
      name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្រ្តក',
    });
    expect(selectBtn).toHaveAttribute('aria-pressed', 'false');
    expect(selectBtn).toHaveTextContent('រើសឈុតនេះ');

    await user.click(selectBtn);

    const selectedBtn = screen.getByRole('button', {
      name: 'ដក កញ្ចប់មង្គលការប្រពៃណី ចេញពីកន្រ្តក',
    });
    expect(selectedBtn).toHaveAttribute('aria-pressed', 'true');
    expect(selectedBtn).toHaveTextContent('✓ បានរើសឈុត');
    expect(
      screen.getByText('បានរើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្រ្តក'),
    ).toHaveAttribute('aria-live', 'polite');

    await user.click(
      screen.getByRole('button', { name: 'មើលព័ត៌មានកញ្ចប់ កញ្ចប់មង្គលការប្រពៃណី' }),
    );
    const dialog = screen.getByRole('dialog');
    const dialogToggle = within(dialog).getByRole('button', {
      name: '✓ បានរើសឈុតក្នុងកន្រ្តក',
    });
    expect(dialogToggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(dialogToggle);
    expect(
      within(dialog).getByRole('button', { name: 'រើសឈុតនេះដាក់កន្រ្តក' }),
    ).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.getByText('បានដក កញ្ចប់មង្គលការប្រពៃណី ចេញពីកន្រ្តក'),
    ).toHaveAttribute('aria-live', 'polite');

    await user.keyboard('{Escape}');
    expect(
      screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្រ្តក' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });
});
