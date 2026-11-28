import { describe, expect, it } from 'vitest';
import type { Category, Dish, ShopInfo, WeddingPackage } from '../../types/menu';
import {
  formatBasketAsText,
  formatSelectionCountLabel,
  normalizeBasketDishIds,
  normalizeBasketPackageIds,
  removeDishFromBasket,
  removePackageFromBasket,
  resolveBasketDishes,
  resolveBasketPackages,
  toggleDishInBasket,
  togglePackageInBasket,
} from './basketLogic';

const CATEGORIES: Category[] = [
  { id: 'appetizers', name: 'ម្ហូបបំពង និងគ្រឿងក្លែម', order: 1 },
  { id: 'soups', name: 'សម្ល និងស៊ុប', order: 2 },
];

const DISHES: Dish[] = [
  {
    id: 'dish-01',
    name: 'ប្រហិតស្រួយ',
    categoryId: 'appetizers',
    image: '/images/dishes/appetizers-480.webp',
    imageAlt: 'ប្រហិតស្រួយ',
    order: 1,
    isPublished: true,
  },
  {
    id: 'dish-37',
    name: 'ស៊ុបក្តាម',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    imageAlt: 'ស៊ុបក្តាម',
    order: 2,
    isPublished: true,
  },
  {
    id: 'dish-75',
    name: '175-8',
    categoryId: 'soups',
    image: '/images/dishes/soups-480.webp',
    imageAlt: '175-8',
    order: 3,
    isPublished: false,
  },
];

const PACKAGES: WeddingPackage[] = [
  {
    id: 'pkg-traditional',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    image: '/images/packages/traditional-480.webp',
    imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
    dishIds: ['dish-01', 'dish-75', 'dish-37', 'dish-01'],
    order: 1,
    isPublished: true,
  },
  {
    id: 'pkg-family',
    name: 'កញ្ចប់ជប់លៀងគ្រួសារ',
    image: '/images/packages/family-480.webp',
    imageAlt: 'កញ្ចប់ជប់លៀងគ្រួសារ',
    dishIds: ['dish-37'],
    order: 2,
    isPublished: true,
  },
  {
    id: 'pkg-draft',
    name: 'កញ្ចប់លាក់',
    image: '/images/packages/special-480.webp',
    imageAlt: 'កញ្ចប់លាក់',
    dishIds: ['dish-01'],
    order: 3,
    isPublished: false,
  },
];

const SHOP_INFO: ShopInfo = {
  shopName: 'សេវាកម្មធ្វើម្ហូប កែវ ប៊ុនសុង',
  menuTitle: 'តារាងរាយមុខម្ហូបរោងការ',
  tagline: 'ខេត្តសៀមរាប',
  ownerName: 'កែវ ប៊ុនសុង',
  phones: ['092 98 23 00'],
  addresses: ['សៀមរាប'],
  serviceNotes: ['ទទួលធ្វើម្ហូបគ្រប់ពិធី'],
  telegramUsername: 'vannceo',
  fallbackImage: '/images/fallback.webp',
};

describe('basketLogic', () => {
  it('normalizes raw dish IDs by pruning duplicates, unknown IDs, and unpublished entries', () => {
    expect(normalizeBasketDishIds(null, DISHES)).toEqual([]);
    expect(normalizeBasketDishIds('dish-01', DISHES)).toEqual([]);
    expect(
      normalizeBasketDishIds(['dish-37', 'dish-75', 123, 'dish-01', 'dish-37', 'missing'], DISHES),
    ).toEqual(['dish-37', 'dish-01']);
  });

  it('normalizes raw package IDs by pruning duplicates, unknown IDs, and unpublished packages', () => {
    expect(normalizeBasketPackageIds(undefined, PACKAGES)).toEqual([]);
    expect(normalizeBasketPackageIds('pkg-traditional', PACKAGES)).toEqual([]);
    expect(
      normalizeBasketPackageIds(
        ['pkg-family', 'pkg-draft', 99, 'pkg-traditional', 'pkg-family', 'missing'],
        PACKAGES,
      ),
    ).toEqual(['pkg-family', 'pkg-traditional']);
  });

  it('toggles published dishes and packages without duplicates and ignores unpublished items', () => {
    const publishedDishIds = new Set(['dish-01', 'dish-37']);

    const afterAddDish = toggleDishInBasket([], 'dish-01', publishedDishIds);
    expect(afterAddDish).toEqual(['dish-01']);
    expect(toggleDishInBasket(afterAddDish, 'dish-75', publishedDishIds)).toEqual(['dish-01']);
    expect(toggleDishInBasket(afterAddDish, 'dish-01', publishedDishIds)).toEqual([]);

    const publishedPkgIds = new Set(['pkg-traditional', 'pkg-family']);
    const afterAddPkg = togglePackageInBasket([], 'pkg-traditional', publishedPkgIds);
    expect(afterAddPkg).toEqual(['pkg-traditional']);
    expect(togglePackageInBasket(afterAddPkg, 'pkg-draft', publishedPkgIds)).toEqual([
      'pkg-traditional',
    ]);
    expect(togglePackageInBasket(afterAddPkg, 'pkg-traditional', publishedPkgIds)).toEqual([]);
  });

  it('removes a single dish or package without mutating the source array', () => {
    const dishSource = ['dish-01', 'dish-37'];
    expect(removeDishFromBasket(dishSource, 'dish-01')).toEqual(['dish-37']);
    expect(dishSource).toEqual(['dish-01', 'dish-37']);

    const pkgSource = ['pkg-traditional', 'pkg-family'];
    expect(removePackageFromBasket(pkgSource, 'pkg-traditional')).toEqual(['pkg-family']);
    expect(pkgSource).toEqual(['pkg-traditional', 'pkg-family']);
  });

  it('formats smart Khmer selection count labels across dish-only, package-only, mixed, and empty states', () => {
    expect(formatSelectionCountLabel(0, 0)).toBe('០ មុខ');
    expect(formatSelectionCountLabel(2, 0)).toBe('២ មុខ');
    expect(formatSelectionCountLabel(0, 1)).toBe('១ ឈុត');
    expect(formatSelectionCountLabel(3, 2)).toBe('២ ឈុត • ៣ មុខ');
  });

  it('resolves basket dishes and packages in selection order and formats chef-readable text without prices', () => {
    const items = resolveBasketDishes(['dish-01', 'dish-75', 'dish-37'], DISHES, CATEGORIES);
    expect(items.map((item) => item.dish.id)).toEqual(['dish-01', 'dish-37']);
    expect(items[0].categoryName).toBe('ម្ហូបបំពង និងគ្រឿងក្លែម');

    const resolvedPkgs = resolveBasketPackages(
      ['pkg-family', 'pkg-draft', 'pkg-traditional', 'pkg-family'],
      PACKAGES,
      DISHES,
    );
    expect(resolvedPkgs.map((pkg) => pkg.id)).toEqual(['pkg-family', 'pkg-traditional']);
    expect(resolvedPkgs[1].dishes.map((dish) => dish.id)).toEqual(['dish-01', 'dish-37']);

    expect(formatBasketAsText([], SHOP_INFO, [])).toBe('');

    const dishOnlyText = formatBasketAsText(items, SHOP_INFO);
    expect(dishOnlyText).toContain(SHOP_INFO.shopName);
    expect(dishOnlyText).toContain('២ មុខ');
    expect(dishOnlyText).toContain('១. ប្រហិតស្រួយ (ម្ហូបបំពង និងគ្រឿងក្លែម)');
    expect(dishOnlyText).toContain('២. ស៊ុបក្តាម (សម្ល និងស៊ុប)');
    expect(dishOnlyText).not.toContain('មុខម្ហូបរើសបន្ថែម');
    expect(dishOnlyText).not.toMatch(/[$៛]|USD|KHR/);

    const packageOnlyText = formatBasketAsText([], SHOP_INFO, [resolvedPkgs[1]]);
    expect(packageOnlyText).toContain('១ ឈុត');
    expect(packageOnlyText).toContain('ឈុតម្ហូបរោងការដែលបានរើស');
    expect(packageOnlyText).toContain('១. កញ្ចប់មង្គលការប្រពៃណី (២ មុខ)');
    expect(packageOnlyText).toContain('   - ១. ប្រហិតស្រួយ');
    expect(packageOnlyText).toContain('   - ២. ស៊ុបក្តាម');
    expect(packageOnlyText).not.toContain('មុខម្ហូបរើសបន្ថែម');
    expect(packageOnlyText).not.toMatch(/[$៛]|USD|KHR/);

    const mixedText = formatBasketAsText(items, SHOP_INFO, [resolvedPkgs[1]]);
    expect(mixedText).toContain('១ ឈុត • ២ មុខ');
    expect(mixedText).toContain('ឈុតម្ហូបរោងការដែលបានរើស');
    expect(mixedText).toContain('មុខម្ហូបរើសបន្ថែម');
    expect(mixedText).toContain('១. ប្រហិតស្រួយ (ម្ហូបបំពង និងគ្រឿងក្លែម)');
    expect(mixedText).not.toMatch(/[$៛]|USD|KHR/);
  });
});
