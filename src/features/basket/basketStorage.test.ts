import { describe, expect, it, vi } from 'vitest';
import type { Dish } from '../../types/menu';
import {
  loadBasketDishIds,
  saveBasketDishIds,
  STORAGE_KEY,
  type StorageLike,
} from './basketStorage';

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
    id: 'dish-75',
    name: '175-8',
    categoryId: 'sides',
    image: '/images/dishes/sides-480.webp',
    imageAlt: '175-8',
    order: 75,
    isPublished: false,
  },
];

function createMemoryStorage(initial?: Record<string, string>): StorageLike {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('basketStorage', () => {
  it('persists only dishIds JSON payload under STORAGE_KEY', () => {
    const storage = createMemoryStorage();
    saveBasketDishIds(['dish-01'], storage);

    expect(storage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');
  });

  it('prunes stale, duplicate, and unpublished IDs on load and cleans stored payload', () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        dishIds: ['dish-01', 'dish-75', 'missing', 'dish-01'],
        guestName: 'should-not-remain',
      }),
    });

    const loaded = loadBasketDishIds(DISHES, storage);
    expect(loaded).toEqual(['dish-01']);
    expect(storage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');
  });

  it('handles corrupted JSON and throwing storage without throwing', () => {
    const badJsonStorage = createMemoryStorage({ [STORAGE_KEY]: '{broken-json' });
    expect(loadBasketDishIds(DISHES, badJsonStorage)).toEqual([]);

    const throwingStorage: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(),
    };

    expect(() => loadBasketDishIds(DISHES, throwingStorage)).not.toThrow();
    expect(loadBasketDishIds(DISHES, throwingStorage)).toEqual([]);
    expect(() => saveBasketDishIds(['dish-01'], throwingStorage)).not.toThrow();
  });
});
