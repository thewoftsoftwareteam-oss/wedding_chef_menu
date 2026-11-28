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
        name: 'ស៊ុបក្តាម',
        categoryId: 'soups',
        image: '/images/dishes/soups-480.webp',
        imageAlt: 'ស៊ុបក្តាម',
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
    const publishedDishIds = new Set(
      DISHES.filter((dish) => dish.isPublished).map((dish) => dish.id),
    );
    const packageIds = new Set(WEDDING_PACKAGES.map((pkg) => pkg.id));
    expect(packageIds.size).toBe(WEDDING_PACKAGES.length);
    expect(WEDDING_PACKAGES.length).toBeGreaterThanOrEqual(3);

    expect(resolvePackageImages('pkg-traditional')).toEqual({ image: '/images/fallback.webp' });
    expect(resolvePackageImages('pkg-traditional', 'unique')).toEqual({
      image: '/images/packages/pkg-traditional-480.webp',
      image960: '/images/packages/pkg-traditional-960.webp',
    });

    for (const pkg of WEDDING_PACKAGES) {
      expect(pkg.image).toBe('/images/fallback.webp');
      expect(pkg.image960).toBeUndefined();
      expect(pkg.dishIds.includes('dish-11')).toBe(false);
      expect(pkg.dishIds.includes('dish-75')).toBe(false);
      expect(new Set(pkg.dishIds).size).toBe(pkg.dishIds.length);
      for (const dishId of pkg.dishIds) {
        expect(publishedDishIds.has(dishId)).toBe(true);
      }
    }

    const resolved = resolvePublishedPackages(WEDDING_PACKAGES, DISHES);
    expect(resolved.length).toBe(WEDDING_PACKAGES.length);
    for (let i = 0; i < resolved.length; i++) {
      expect(resolved[i].dishes.length).toBe(WEDDING_PACKAGES[i].dishIds.length);
    }

    const traditional = resolved.find((pkg) => pkg.id === 'pkg-traditional');
    expect(traditional).toBeDefined();
    expect(traditional?.dishes.map((dish) => dish.id)).toEqual([
      'dish-02',
      'dish-78',
      'dish-79',
      'dish-24',
      'dish-80',
      'dish-81',
      'dish-82',
      'dish-83',
    ]);
    expect(traditional?.dishes.map((dish) => dish.name)).toEqual([
      'គ្រឿងក្លែមសាមគ្គី',
      'ញាំបង្គារជើងមាន់',
      'បង្កងខ្ទិះនំប៉័ង',
      'ឆាចំរុះ (ផ្សិត, ពោត, មឹក, បង្គារ)',
      'ត្រីតុកែចំហុយទឹកស៊ីអ៉ីវ',
      'សម្លម្ជូរពងត្រី + ត្រីឆ្អើរ',
      'បាយស + បាយឆា',
      'បង្អែមលោតឆិត',
    ]);
  });
});
