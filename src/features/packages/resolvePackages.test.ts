import { describe, expect, it } from 'vitest';
import { DISHES } from '../../data/dishes';
import { resolvePackageImages, WEDDING_PACKAGES } from '../../data/packages';
import type { Dish, WeddingPackage } from '../../types/menu';
import { resolvePublishedPackages } from './resolvePackages';

describe('resolvePublishedPackages', () => {
  it('filters unpublished packages, sorts by order, deduplicates dishIds, and omits unpublished or missing dishes', () => {
    const dishes: Dish[] = [
      {
        id: 'd1',
        name: 'ប្រហិតស្រួយ',
        categoryId: 'appetizers',
        image: '/images/dishes/appetizers-480.webp',
        imageAlt: 'ប្រហិតស្រួយ',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'ស៊ុបក្ដាម',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'ស៊ុបក្ដាម',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd-hidden',
        name: '175-8',
        categoryId: 'sides',
        image: '/images/dishes/sides-480.webp',
        imageAlt: '175-8',
        order: 3,
        isPublished: false,
      },
    ];

    const packages: WeddingPackage[] = [
      {
        id: 'pkg-second',
        name: 'កញ្ចប់ទី២',
        image: '/images/packages/special-480.webp',
        imageAlt: 'កញ្ចប់ទី២',
        dishIds: ['d2'],
        order: 2,
        isPublished: true,
      },
      {
        id: 'pkg-hidden',
        name: 'កញ្ចប់លាក់',
        image: '/images/packages/family-480.webp',
        imageAlt: 'កញ្ចប់លាក់',
        dishIds: ['d1'],
        order: 0,
        isPublished: false,
      },
      {
        id: 'pkg-first',
        name: 'កញ្ចប់ទី១',
        image: '/images/packages/traditional-480.webp',
        imageAlt: 'កញ្ចប់ទី១',
        dishIds: ['d2', 'd-hidden', 'd1', 'd2', 'missing-id'],
        order: 1,
        isPublished: true,
      },
    ];

    const result = resolvePublishedPackages(packages, dishes);
    expect(result.map((pkg) => pkg.id)).toEqual(['pkg-first', 'pkg-second']);
    expect(result[0].dishes.map((dish) => dish.id)).toEqual(['d2', 'd1']);
    expect(result[1].dishes.map((dish) => dish.id)).toEqual(['d2']);
  });

  it('validates seeded WEDDING_PACKAGES against published DISHES', () => {
    const publishedDishes = DISHES.filter((dish) => dish.isPublished);
    const publishedDishIds = new Set(publishedDishes.map((dish) => dish.id));
    const dishById = new Map(DISHES.map((dish) => [dish.id, dish]));
    const packageIds = new Set(WEDDING_PACKAGES.map((pkg) => pkg.id));
    expect(packageIds.size).toBe(WEDDING_PACKAGES.length);
    expect(WEDDING_PACKAGES.length).toBeGreaterThan(0);

    expect(resolvePackageImages('pkg-traditional')).toEqual({ image: '/images/fallback.webp' });
    expect(resolvePackageImages('pkg-traditional', 'unique')).toEqual({
      image: '/images/packages/pkg-traditional-480.webp',
      image960: '/images/packages/pkg-traditional-960.webp',
    });

    for (const pkg of WEDDING_PACKAGES) {
      expect(pkg.image.endsWith('.webp')).toBe(true);
      if (pkg.image === '/images/fallback.webp') {
        expect(pkg.image960).toBeUndefined();
      } else {
        expect(pkg.image).toBe(`/images/packages/${pkg.id}-480.webp`);
        expect(pkg.image960).toBe(`/images/packages/${pkg.id}-960.webp`);
      }

      expect(pkg.dishIds.includes('dish-11')).toBe(false);
      expect(pkg.dishIds.includes('dish-75')).toBe(false);
      expect(new Set(pkg.dishIds).size).toBe(pkg.dishIds.length);
      for (const dishId of pkg.dishIds) {
        expect(publishedDishIds.has(dishId)).toBe(true);
      }
    }

    const expectedPackages = [...WEDDING_PACKAGES]
      .filter((pkg) => pkg.isPublished)
      .sort((a, b) => a.order - b.order);
    const resolved = resolvePublishedPackages(WEDDING_PACKAGES, DISHES);
    expect(resolved.map((pkg) => pkg.id)).toEqual(expectedPackages.map((pkg) => pkg.id));

    for (let i = 0; i < resolved.length; i++) {
      expect(resolved[i].dishes.map((dish) => dish.id)).toEqual(expectedPackages[i].dishIds);
      expect(resolved[i].dishes.map((dish) => dish.name)).toEqual(
        expectedPackages[i].dishIds.map((id) => dishById.get(id)?.name),
      );
    }
  });
});
