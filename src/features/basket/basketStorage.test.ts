import { describe, expect, it, vi } from 'vitest';
import type { Dish, WeddingPackage } from '../../types/menu';
import {
  loadBasketDishIds,
  loadBasketSelection,
  saveBasketDishIds,
  saveBasketSelection,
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

const PACKAGES: WeddingPackage[] = [
  {
    id: 'pkg-traditional',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    image: '/images/packages/traditional-480.webp',
    imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
    dishIds: ['dish-01'],
    order: 1,
    isPublished: true,
  },
  {
    id: 'pkg-hidden',
    name: 'កញ្ចប់មិនផ្សាយ',
    image: '/images/packages/family-480.webp',
    imageAlt: 'កញ្ចប់មិនផ្សាយ',
    dishIds: ['dish-01'],
    order: 2,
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
  it('persists only dishIds JSON payload under STORAGE_KEY when no packages are selected', () => {
    const storage = createMemoryStorage();
    saveBasketDishIds(['dish-01'], storage);
    expect(storage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    saveBasketSelection({ dishIds: ['dish-01'], packageIds: [] }, storage);
    expect(storage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    saveBasketSelection({ dishIds: ['dish-01'], packageIds: ['pkg-traditional'] }, storage);
    expect(storage.getItem(STORAGE_KEY)).toBe(
      '{"dishIds":["dish-01"],"packageIds":["pkg-traditional"]}',
    );
  });

  it('loads legacy dishIds payload cleanly and prunes stale, duplicate, unpublished, and extra keys', () => {
    const legacyStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({ dishIds: ['dish-01'] }),
    });
    expect(loadBasketSelection(DISHES, PACKAGES, legacyStorage)).toEqual({
      dishIds: ['dish-01'],
      packageIds: [],
    });
    expect(legacyStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    const dirtyStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        dishIds: ['dish-01', 'dish-75', 'missing', 'dish-01'],
        packageIds: ['pkg-traditional', 'pkg-hidden', 'pkg-traditional', 'missing-pkg'],
        guestName: 'should-not-remain',
        contact: '092 98 23 00',
      }),
    });

    const loaded = loadBasketSelection(DISHES, PACKAGES, dirtyStorage);
    expect(loaded).toEqual({
      dishIds: ['dish-01'],
      packageIds: ['pkg-traditional'],
    });
    expect(dirtyStorage.getItem(STORAGE_KEY)).toBe(
      '{"dishIds":["dish-01"],"packageIds":["pkg-traditional"]}',
    );

    const dishOnlyDirtyStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        dishIds: ['dish-01', 'dish-75', 'missing', 'dish-01'],
        guestName: 'should-not-remain',
      }),
    });
    expect(loadBasketDishIds(DISHES, dishOnlyDirtyStorage)).toEqual(['dish-01']);
    expect(dishOnlyDirtyStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');
  });

  it('handles corrupted JSON and throwing storage without throwing', () => {
    const badJsonStorage = createMemoryStorage({ [STORAGE_KEY]: '{broken-json' });
    expect(loadBasketSelection(DISHES, PACKAGES, badJsonStorage)).toEqual({
      dishIds: [],
      packageIds: [],
    });

    const throwingStorage: StorageLike = {
      getItem: vi.fn(() => {
        throw new Error('SecurityError');
      }),
      setItem: vi.fn(() => {
        throw new Error('QuotaExceededError');
      }),
      removeItem: vi.fn(),
    };

    expect(() => loadBasketSelection(DISHES, PACKAGES, throwingStorage)).not.toThrow();
    expect(loadBasketSelection(DISHES, PACKAGES, throwingStorage)).toEqual({
      dishIds: [],
      packageIds: [],
    });
    expect(() =>
      saveBasketSelection({ dishIds: ['dish-01'], packageIds: ['pkg-traditional'] }, throwingStorage),
    ).not.toThrow();
  });
});
