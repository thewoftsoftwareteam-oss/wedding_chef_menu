import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import type { Category, Dish } from '../../types/menu';
import {
  ALL_CATEGORY_ID,
  filterDishes,
  filterDishesByCategory,
  getPublishedCategories,
  getPublishedDishes,
  groupDishesByCategory,
  normalizeSearchQuery,
} from './filterDishes';

describe('filterDishes helpers', () => {
  it('sorts categories by order without mutating input', () => {
    const input: Category[] = [
      { id: 'b', name: 'ប្រភេទ ខ', order: 2 },
      { id: 'a', name: 'ប្រភេទ ក', order: 1 },
    ];

    const result = getPublishedCategories(input);

    expect(result.map((item) => item.id)).toEqual(['a', 'b']);
    expect(input.map((item) => item.id)).toEqual(['b', 'a']);
  });

  it('excludes unpublished dishes and sorts by order', () => {
    const input: Dish[] = [
      {
        id: 'd2',
        name: 'ម្ហូបទី២',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'ម្ហូបទី២',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd3',
        name: 'លាក់ទុក',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'លាក់ទុក',
        order: 3,
        isPublished: false,
      },
      {
        id: 'd1',
        name: 'ម្ហូបទី១',
        categoryId: 'salads',
        image: '/images/dishes/salads-480.webp',
        imageAlt: 'ម្ហូបទី១',
        order: 1,
        isPublished: true,
      },
    ];

    const result = getPublishedDishes(input);
    expect(result.map((item) => item.id)).toEqual(['d1', 'd2']);
  });

  it('filters published dishes by category and returns all for ALL_CATEGORY_ID', () => {
    const input: Dish[] = [
      {
        id: 'd1',
        name: 'ញាំ',
        categoryId: 'salads',
        image: '/images/dishes/salads-480.webp',
        imageAlt: 'ញាំ',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'ស៊ុប',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'ស៊ុប',
        order: 2,
        isPublished: true,
      },
    ];

    expect(filterDishesByCategory(input, ALL_CATEGORY_ID).map((d) => d.id)).toEqual(['d1', 'd2']);
    expect(filterDishesByCategory(input, 'soups').map((d) => d.id)).toEqual(['d2']);
    expect(filterDishesByCategory(input, 'empty')).toEqual([]);
  });

  it('normalizes search queries and combines searchQuery with categoryId while hiding unpublished dishes', () => {
    expect(normalizeSearchQuery('  តុងយ៉ាំ   បង្គា  ')).toBe('តុងយ៉ាំ បង្គា');
    expect(normalizeSearchQuery('  Soup   Mix ')).toBe('soup mix');

    const input: Dish[] = [
      {
        id: 'd1',
        name: 'ប្រហិតស្រួយ',
        categoryId: 'appetizers',
        image: '/images/dishes/appetizers-480.webp',
        imageAlt: 'ប្រហិតស្រួយ',
        description: 'ទឹកជ្រលក់ហឹរ',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'តុងយ៉ាំបង្គា',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'តុងយ៉ាំបង្គា',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd3',
        name: 'តុងយ៉ាំលាក់',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'តុងយ៉ាំលាក់',
        order: 3,
        isPublished: false,
      },
    ];

    expect(
      filterDishes({ dishes: input, categoryId: ALL_CATEGORY_ID, searchQuery: '   ' }).map((d) => d.id),
    ).toEqual(['d1', 'd2']);
    expect(
      filterDishes({ dishes: input, categoryId: ALL_CATEGORY_ID, searchQuery: 'តុងយ៉ាំ' }).map((d) => d.id),
    ).toEqual(['d2']);
    expect(
      filterDishes({ dishes: input, categoryId: 'appetizers', searchQuery: 'តុងយ៉ាំ' }),
    ).toEqual([]);
    expect(
      filterDishes({ dishes: input, categoryId: 'appetizers', searchQuery: 'ហឹរ' }).map((d) => d.id),
    ).toEqual(['d1']);

    const firstPublished = getPublishedDishes(DISHES)[0];
    expect(
      filterDishes({
        dishes: DISHES,
        categoryId: firstPublished.categoryId,
        searchQuery: firstPublished.name,
      }).map((d) => d.id),
    ).toContain(firstPublished.id);
    expect(
      filterDishes({ dishes: DISHES, categoryId: ALL_CATEGORY_ID, searchQuery: 'ចាបបំពង' }).map(
        (d) => d.id,
      ),
    ).toEqual(
      getPublishedDishes(DISHES)
        .filter((d) => d.name.includes('ចាបបំពង'))
        .map((d) => d.id),
    );
    expect(
      filterDishes({ dishes: DISHES, categoryId: ALL_CATEGORY_ID, searchQuery: '175' }),
    ).toEqual([]);
  });

  it('validates seeded menu integrity and hides unpublished dishes', () => {
    const sortedCategories = getPublishedCategories(CATEGORIES);
    expect(sortedCategories.length).toBeGreaterThan(0);
    expect(sortedCategories.map((category) => category.order)).toEqual(
      sortedCategories.map((_, index) => index + 1),
    );

    const categoryIds = new Set(CATEGORIES.map((category) => category.id));
    expect(categoryIds.size).toBe(CATEGORIES.length);
    for (const category of CATEGORIES) {
      expect(category.name.trim().length).toBeGreaterThan(0);
    }

    const dishIds = new Set(DISHES.map((dish) => dish.id));
    expect(dishIds.size).toBe(DISHES.length);
    expect(DISHES.length).toBeGreaterThan(0);

    const dishOrders = new Set(DISHES.map((dish) => dish.order));
    expect(dishOrders.size).toBe(DISHES.length);

    const published = getPublishedDishes(DISHES);
    expect(published.length).toBeGreaterThan(0);
    expect(new Set(published.map((dish) => dish.name)).size).toBe(published.length);

    expect(
      published.some((dish) => dish.id === 'dish-11' || dish.id === 'dish-75' || dish.name === '175-8'),
    ).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-11')?.isPublished).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-75')?.isPublished).toBe(false);
    expect(published.filter((dish) => dish.name === 'ចាបបំពង')).toHaveLength(1);

    const uniqueImagePaths = new Set<string>();
    const uniqueImage960Paths = new Set<string>();
    let uniqueCount = 0;
    let placeholderCount = 0;

    for (const dish of DISHES) {
      expect(categoryIds.has(dish.categoryId)).toBe(true);
      expect(dish.name.trim().length).toBeGreaterThan(0);
      expect(dish.imageAlt.trim().length).toBeGreaterThan(0);
      expect(dish.image.endsWith('.webp')).toBe(true);

      if (dish.image === '/images/fallback.webp') {
        placeholderCount += 1;
        expect(dish.image960).toBeUndefined();
      } else {
        uniqueCount += 1;
        expect(dish.image).toBe(`/images/dishes/${dish.id}-480.webp`);
        expect(dish.image960).toBe(`/images/dishes/${dish.id}-960.webp`);
        expect(uniqueImagePaths.has(dish.image)).toBe(false);
        expect(uniqueImage960Paths.has(dish.image960!)).toBe(false);
        uniqueImagePaths.add(dish.image);
        uniqueImage960Paths.add(dish.image960!);
      }
    }
    expect(uniqueCount + placeholderCount).toBe(DISHES.length);

    let categorizedPublishedTotal = 0;
    for (const category of sortedCategories) {
      const categoryDishes = filterDishesByCategory(DISHES, category.id);
      const expectedInCategory = published.filter((dish) => dish.categoryId === category.id);
      expect(categoryDishes).toEqual(expectedInCategory);
      categorizedPublishedTotal += categoryDishes.length;
    }
    expect(categorizedPublishedTotal).toBe(published.length);
  });

  it('enforces Khmer dictionary spelling consistency in DISHES while preserving colloquial menu terms', () => {
    const legacyTypos = [
      'បង្គារ',
      'សម្លរ',
      'ឆាចំរុះ',
      'ទឹកស៊ីអ៉ីវ',
      'មីសួរ',
      'លោតឆិត',
      'កណ្តុរ',
      'ក្តាម',
      'ញ៉ាំ',
      'នំចែកបុក',
      'ចំហ៊ុយ',
    ];

    for (const dish of DISHES) {
      for (const typo of legacyTypos) {
        expect(dish.name).not.toContain(typo);
        expect(dish.imageAlt).not.toContain(typo);
      }
      expect(dish.name).not.toContain('\u1793\u17D2\u179A\u17D2\u178F');
    }

    const preservedColloquialTerms = [
      'ត្រយ៉ូងចេក',
      'ត្រីតុកែ',
      'សាំងហ្គាពួ',
      'ស៊ុបបៅហឺ',
      'ឆាបិស្ទឹក',
      'ចែយ៉ពពា',
      'សាច់គោទ្រនួច',
      'ភ្លាក្រៅអង្គការ',
      'ម៉ាំង៉ូវ',
      'ឈន់ឆាយ',
      'យាវគោពោះគោ',
    ];

    for (const term of preservedColloquialTerms) {
      expect(DISHES.some((dish) => dish.name.includes(term))).toBe(true);
    }
  });

  it('groups published dishes by sorted category order, omits empty categories, ignores unknown categoryIds, and preserves inputs', () => {
    const categoriesInput: Category[] = [
      { id: 'soups', name: 'សម្ល និងស៊ុប', order: 3 },
      { id: 'empty-only-unpublished', name: 'ប្រភេទលាក់', order: 2 },
      { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
      { id: 'empty-no-dishes', name: 'ប្រភេទទទេ', order: 4 },
    ];
    const dishesInput: Dish[] = [
      {
        id: 'd-soup-late',
        name: 'ស៊ុបក្រោយ',
        categoryId: 'soups',
        image: '/images/fallback.webp',
        imageAlt: 'ស៊ុបក្រោយ',
        order: 20,
        isPublished: true,
      },
      {
        id: 'd-orphan',
        name: 'ម្ហូបគ្មានប្រភេទ',
        categoryId: 'unknown-category',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូបគ្មានប្រភេទ',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd-hidden-only',
        name: 'លាក់ទុក',
        categoryId: 'empty-only-unpublished',
        image: '/images/fallback.webp',
        imageAlt: 'លាក់ទុក',
        order: 1,
        isPublished: false,
      },
      {
        id: 'd-app-2',
        name: 'អាហារទី២',
        categoryId: 'appetizers',
        image: '/images/fallback.webp',
        imageAlt: 'អាហារទី២',
        order: 10,
        isPublished: true,
      },
      {
        id: 'd-soup-hidden',
        name: 'ស៊ុបលាក់',
        categoryId: 'soups',
        image: '/images/fallback.webp',
        imageAlt: 'ស៊ុបលាក់',
        order: 5,
        isPublished: false,
      },
      {
        id: 'd-app-1',
        name: 'អាហារទី១',
        categoryId: 'appetizers',
        image: '/images/fallback.webp',
        imageAlt: 'អាហារទី១',
        order: 3,
        isPublished: true,
      },
      {
        id: 'd-soup-early',
        name: 'ស៊ុបមុន',
        categoryId: 'soups',
        image: '/images/fallback.webp',
        imageAlt: 'ស៊ុបមុន',
        order: 4,
        isPublished: true,
      },
    ];

    const groups = groupDishesByCategory(dishesInput, categoriesInput);

    expect(groups.map((group) => group.category.id)).toEqual(['appetizers', 'soups']);
    expect(groups[0].dishes.map((dish) => dish.id)).toEqual(['d-app-1', 'd-app-2']);
    expect(groups[1].dishes.map((dish) => dish.id)).toEqual(['d-soup-early', 'd-soup-late']);

    // Input arrays remain unmutated.
    expect(categoriesInput.map((category) => category.id)).toEqual([
      'soups',
      'empty-only-unpublished',
      'appetizers',
      'empty-no-dishes',
    ]);
    expect(dishesInput.map((dish) => dish.id)).toEqual([
      'd-soup-late',
      'd-orphan',
      'd-hidden-only',
      'd-app-2',
      'd-soup-hidden',
      'd-app-1',
      'd-soup-early',
    ]);

    expect(groupDishesByCategory([], categoriesInput)).toEqual([]);
    expect(groupDishesByCategory(dishesInput, [])).toEqual([]);

    const seededGroups = groupDishesByCategory(DISHES, CATEGORIES);
    const sortedCategories = getPublishedCategories(CATEGORIES);
    const published = getPublishedDishes(DISHES);
    expect(seededGroups.map((group) => group.category.id)).toEqual(
      sortedCategories
        .filter((category) => published.some((dish) => dish.categoryId === category.id))
        .map((category) => category.id),
    );
    expect(seededGroups.reduce((sum, group) => sum + group.dishes.length, 0)).toBe(published.length);
  });
});
