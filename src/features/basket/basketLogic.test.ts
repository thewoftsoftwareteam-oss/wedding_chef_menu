import { describe, expect, it } from 'vitest';
import type { Category, Dish, ShopInfo } from '../../types/menu';
import {
  formatBasketAsText,
  normalizeBasketDishIds,
  removeDishFromBasket,
  resolveBasketDishes,
  toggleDishInBasket,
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

  it('toggles published dishes without duplicates and ignores unpublished dishes when adding', () => {
    const publishedIds = new Set(['dish-01', 'dish-37']);

    const afterAdd = toggleDishInBasket([], 'dish-01', publishedIds);
    expect(afterAdd).toEqual(['dish-01']);

    const afterUnpublished = toggleDishInBasket(afterAdd, 'dish-75', publishedIds);
    expect(afterUnpublished).toEqual(['dish-01']);

    const afterRemove = toggleDishInBasket(afterAdd, 'dish-01', publishedIds);
    expect(afterRemove).toEqual([]);
  });

  it('removes a single dish without mutating the source array', () => {
    const source = ['dish-01', 'dish-37'];
    expect(removeDishFromBasket(source, 'dish-01')).toEqual(['dish-37']);
    expect(source).toEqual(['dish-01', 'dish-37']);
  });

  it('resolves basket dishes with category names and formats chef-readable text without prices', () => {
    const items = resolveBasketDishes(['dish-01', 'dish-75', 'dish-37'], DISHES, CATEGORIES);
    expect(items.map((item) => item.dish.id)).toEqual(['dish-01', 'dish-37']);
    expect(items[0].categoryName).toBe('ម្ហូបបំពង និងគ្រឿងក្លែម');

    expect(formatBasketAsText([], SHOP_INFO)).toBe('');

    const text = formatBasketAsText(items, SHOP_INFO);
    expect(text).toContain(SHOP_INFO.shopName);
    expect(text).toContain('២ មុខ');
    expect(text).toContain('១. ប្រហិតស្រួយ (ម្ហូបបំពង និងគ្រឿងក្លែម)');
    expect(text).toContain('២. ស៊ុបក្តាម (សម្ល និងស៊ុប)');
    expect(text).not.toMatch(/[$៛]|USD|KHR/);
  });
});
