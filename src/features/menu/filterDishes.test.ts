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
    expect(DISHES.length).toBe(83);

    const published = getPublishedDishes(DISHES);
    expect(published.length).toBe(81);
    expect(new Set(published.map((dish) => dish.name)).size).toBe(published.length);
    expect(
      published.some((dish) => dish.id === 'dish-11' || dish.id === 'dish-75' || dish.name === '175-8'),
    ).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-11')?.isPublished).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-75')?.isPublished).toBe(false);

    expect(DISHES.find((dish) => dish.id === 'dish-10')?.name).toBe('ចែយ៉ពពា');
    expect(DISHES.find((dish) => dish.id === 'dish-11')?.name).toBe('ចាបបំពង');
    expect(DISHES.find((dish) => dish.id === 'dish-22')?.name).toBe('ឆាបិស្ទឹក');
    expect(DISHES.find((dish) => dish.id === 'dish-54')?.name).toBe('ម្ជូរព្រៃបង្គារ សាច់មាន់');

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
    expect(uniqueCount).toBe(6);
    expect(placeholderCount).toBe(77);
    expect(publishedPlaceholderCount).toBe(75);
    expect(uniqueCount + placeholderCount).toBe(DISHES.length);

    const photographedIds = ['dish-14', 'dish-24', 'dish-34', 'dish-51', 'dish-73', 'dish-82'];
    expect(DISHES.filter((dish) => dish.image !== '/images/fallback.webp').map((dish) => dish.id)).toEqual(
      photographedIds,
    );
    for (const id of photographedIds) {
      const dish = DISHES.find((item) => item.id === id);
      expect(dish?.image).toBe(`/images/dishes/${id}-480.webp`);
      expect(dish?.image960).toBe(`/images/dishes/${id}-960.webp`);
    }

    expect(filterDishesByCategory(DISHES, 'sides').map((dish) => dish.id)).toEqual([
      'dish-67',
      'dish-74',
      'dish-extra-khtei',
      'dish-extra-roti',
      'dish-79',
    ]);
    expect(filterDishesByCategory(DISHES, 'rice').map((dish) => dish.id)).toEqual(['dish-82']);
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
