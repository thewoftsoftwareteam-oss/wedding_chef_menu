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
    expect(published.length).toBe(82);
    expect(published.some((dish) => dish.id === 'dish-75' || dish.name === '175-8')).toBe(false);
    expect(DISHES.find((dish) => dish.id === 'dish-75')?.isPublished).toBe(false);

    for (const dish of DISHES) {
      expect(categoryIds.has(dish.categoryId)).toBe(true);
      expect(dish.image.endsWith('.webp')).toBe(true);
      if (dish.image960) {
        expect(dish.image960.endsWith('.webp')).toBe(true);
      }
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
