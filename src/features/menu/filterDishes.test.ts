import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import type { Category, Dish } from '../../types/menu';
import {
  ALL_CATEGORY_ID,
  filterDishesByCategory,
  getPublishedCategories,
  getPublishedDishes,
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

  it('validates seeded menu integrity and hides 175-8', () => {
    const categoryIds = new Set(CATEGORIES.map((category) => category.id));
    expect(categoryIds.size).toBe(CATEGORIES.length);

    const dishIds = new Set(DISHES.map((dish) => dish.id));
    expect(dishIds.size).toBe(DISHES.length);
    expect(DISHES.length).toBe(77);

    const published = getPublishedDishes(DISHES);
    expect(published.length).toBe(76);
    expect(published.some((dish) => dish.name === '175-8')).toBe(false);

    for (const dish of DISHES) {
      expect(categoryIds.has(dish.categoryId)).toBe(true);
      expect(dish.image.endsWith('.webp')).toBe(true);
      if (dish.image960) {
        expect(dish.image960.endsWith('.webp')).toBe(true);
      }
    }
  });
});
