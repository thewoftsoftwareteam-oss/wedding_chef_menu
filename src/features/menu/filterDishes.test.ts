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
    expect(normalizeSearchQuery('  តុងយ៉ាំ   បង្គារ  ')).toBe('តុងយ៉ាំ បង្គារ');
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
        name: 'តុងយ៉ាំបង្គារ',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'តុងយ៉ាំបង្គារ',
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

    expect(
      filterDishes({ dishes: DISHES, categoryId: ALL_CATEGORY_ID, searchQuery: 'លោតឆិត' }).map((d) => d.id),
    ).toEqual(['dish-83']);
    expect(
      filterDishes({ dishes: DISHES, categoryId: 'rice', searchQuery: 'ហាយណាំ' }).map((d) => d.id),
    ).toEqual(['dish-93']);
    expect(
      filterDishes({ dishes: DISHES, categoryId: 'sides', searchQuery: 'បង្កង' }).map((d) => d.id),
    ).toEqual(['dish-79']);
    expect(
      filterDishes({ dishes: DISHES, categoryId: ALL_CATEGORY_ID, searchQuery: '175' }),
    ).toEqual([]);
  });

  it('validates seeded menu integrity and hides 175-8', () => {
    expect(getPublishedCategories(CATEGORIES)).toEqual([
      { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
      { id: 'salads', name: 'ញាំ និងភ្លា', order: 2 },
      { id: 'stir-fries', name: 'ម្ហូបឆា', order: 3 },
      { id: 'specials', name: 'ម្ហូបពិសេស និងដុត/ចំហុយ', order: 4 },
      { id: 'soups', name: 'សម្ល និងស៊ុប', order: 5 },
      { id: 'sides', name: 'ម្ហូបបន្ថែម និងនំ', order: 6 },
      { id: 'rice', name: 'បាយស បាយឆា', order: 7 },
      { id: 'desserts', name: 'បង្អែម', order: 8 },
    ]);

    const categoryIds = new Set(CATEGORIES.map((category) => category.id));
    expect(categoryIds.size).toBe(CATEGORIES.length);

    const dishIds = new Set(DISHES.map((dish) => dish.id));
    expect(dishIds.size).toBe(DISHES.length);
    expect(DISHES.length).toBe(93);

    const published = getPublishedDishes(DISHES);
    expect(published.length).toBe(91);
    expect(new Set(published.map((dish) => dish.name)).size).toBe(published.length);
    expect(
      published.some((dish) => dish.id === 'dish-11' || dish.id === 'dish-75' || dish.name === '175-8'),
    ).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-11')?.isPublished).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-75')?.isPublished).toBe(false);

    expect(DISHES.find((dish) => dish.id === 'dish-03')?.name).toBe(
      'ញ៉ាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
    );
    expect(DISHES.find((dish) => dish.id === 'dish-10')?.name).toBe('ចែយ៉ពពា');
    expect(DISHES.find((dish) => dish.id === 'dish-11')?.name).toBe('ចាបបំពង');
    expect(DISHES.find((dish) => dish.id === 'dish-22')?.name).toBe('ឆាបិស្ទឹក');
    expect(DISHES.find((dish) => dish.id === 'dish-46')?.name).toBe('ស្ងោរឈន់ឆាយ');
    expect(DISHES.find((dish) => dish.id === 'dish-50')?.name).toBe('ស្ងោរជ្រក់បង្កង');
    expect(DISHES.find((dish) => dish.id === 'dish-54')?.name).toBe('ម្ជូរព្រៃបង្គារ សាច់មាន់');
    expect(DISHES.find((dish) => dish.id === 'dish-63')?.name).toBe('ហ៊ួគឹង');
    expect(DISHES.find((dish) => dish.id === 'dish-68')?.name).toBe('ត្រីបឹងកញ្ឆែត');

    expect(
      DISHES.filter((dish) => dish.order >= 84).map((dish) => ({
        order: dish.order,
        id: dish.id,
        name: dish.name,
        categoryId: dish.categoryId,
        isPublished: dish.isPublished,
      })),
    ).toEqual([
      { order: 84, id: 'dish-84', name: 'គ្រាប់ចន្ទី', categoryId: 'appetizers', isPublished: true },
      { order: 85, id: 'dish-85', name: 'មហាសម្បត្តិទាំង៥', categoryId: 'appetizers', isPublished: true },
      { order: 86, id: 'dish-86', name: 'ឆាគ្រឿងសមុទ្រ', categoryId: 'stir-fries', isPublished: true },
      { order: 87, id: 'dish-87', name: 'ឆាមីគីឡូសាច់គោ', categoryId: 'stir-fries', isPublished: true },
      { order: 88, id: 'dish-88', name: 'ឆាមីគ្រឿងសមុទ្រ', categoryId: 'stir-fries', isPublished: true },
      { order: 89, id: 'dish-89', name: 'ស្តេកសាច់គោម្រេច', categoryId: 'specials', isPublished: true },
      { order: 90, id: 'dish-90', name: 'ទាខ្វៃ', categoryId: 'specials', isPublished: true },
      { order: 91, id: 'dish-91', name: 'ទាប៉េកាំង', categoryId: 'specials', isPublished: true },
      { order: 92, id: 'dish-92', name: 'មាន់ត្រជាក់', categoryId: 'specials', isPublished: true },
      { order: 93, id: 'dish-93', name: 'បាយហាយណាំ', categoryId: 'rice', isPublished: true },
    ]);

    let uniqueCount = 0;
    let placeholderCount = 0;
    let publishedPlaceholderCount = 0;

    for (const dish of DISHES) {
      expect(categoryIds.has(dish.categoryId)).toBe(true);
      expect(dish.image.endsWith('.webp')).toBe(true);
      if (dish.image === '/images/fallback.webp') {
        placeholderCount += 1;
        if (dish.isPublished) {
          publishedPlaceholderCount += 1;
        }
        expect(dish.image960).toBeUndefined();
      } else {
        uniqueCount += 1;
      }
    }
    expect(uniqueCount).toBe(29);
    expect(placeholderCount).toBe(64);
    expect(publishedPlaceholderCount).toBe(62);
    expect(uniqueCount + placeholderCount).toBe(DISHES.length);

    const photographedIds = [
      'dish-01',
      'dish-02',
      'dish-03',
      'dish-09',
      'dish-10',
      'dish-14',
      'dish-24',
      'dish-28',
      'dish-41',
      'dish-43',
      'dish-44',
      'dish-46',
      'dish-49',
      'dish-50',
      'dish-51',
      'dish-53',
      'dish-63',
      'dish-68',
      'dish-82',
      'dish-84',
      'dish-85',
      'dish-86',
      'dish-87',
      'dish-88',
      'dish-89',
      'dish-90',
      'dish-91',
      'dish-92',
      'dish-93',
    ];
    expect(DISHES.filter((dish) => dish.image !== '/images/fallback.webp').map((dish) => dish.id)).toEqual(
      photographedIds,
    );
    for (const id of photographedIds) {
      const dish = DISHES.find((item) => item.id === id);
      expect(dish?.image).toBe(`/images/dishes/${id}-480.webp`);
      expect(dish?.image960).toBe(`/images/dishes/${id}-960.webp`);
    }

    for (const revertedId of ['dish-34', 'dish-73']) {
      const revertedDish = DISHES.find((item) => item.id === revertedId);
      expect(revertedDish?.image).toBe('/images/fallback.webp');
      expect(revertedDish?.image960).toBeUndefined();
    }

    expect(filterDishesByCategory(DISHES, 'sides').map((dish) => dish.id)).toEqual([
      'dish-67',
      'dish-74',
      'dish-extra-khtei',
      'dish-extra-roti',
      'dish-79',
    ]);
    expect(filterDishesByCategory(DISHES, 'rice').map((dish) => dish.id)).toEqual([
      'dish-82',
      'dish-93',
    ]);
    expect(filterDishesByCategory(DISHES, 'desserts').map((dish) => dish.id)).toEqual(['dish-83']);
    for (const categoryId of [
      'appetizers',
      'salads',
      'stir-fries',
      'specials',
      'soups',
      'sides',
      'rice',
      'desserts',
    ]) {
      expect(filterDishesByCategory(DISHES, categoryId).length).toBeGreaterThan(0);
    }
  });
});
