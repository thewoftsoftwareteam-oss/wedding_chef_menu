import type { Category, Dish, ShopInfo, WeddingPackage } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import {
  indexPublishedDishes,
  resolvePublishedPackages,
  type ResolvedWeddingPackage,
} from '../packages/resolvePackages';

export type BasketDishItem = {
  dish: Dish;
  categoryName?: string;
};

function normalizePublishedIds(rawIds: unknown, publishedIds: ReadonlySet<string>): string[] {
  if (!Array.isArray(rawIds)) {
    return [];
  }

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const id of rawIds) {
    if (typeof id !== 'string' || seen.has(id) || !publishedIds.has(id)) {
      continue;
    }
    seen.add(id);
    normalized.push(id);
  }

  return normalized;
}

function togglePublishedId(
  ids: readonly string[],
  targetId: string,
  publishedIds: ReadonlySet<string>,
): string[] {
  if (ids.includes(targetId)) {
    return ids.filter((id) => id !== targetId);
  }
  if (!publishedIds.has(targetId)) {
    return [...ids];
  }
  return [...ids, targetId];
}

function removeId(ids: readonly string[], targetId: string): string[] {
  return ids.filter((id) => id !== targetId);
}

export function normalizeBasketDishIds(rawIds: unknown, dishes: readonly Dish[]): string[] {
  const publishedIds = new Set(dishes.filter((dish) => dish.isPublished).map((dish) => dish.id));
  return normalizePublishedIds(rawIds, publishedIds);
}

export function normalizeBasketPackageIds(
  rawIds: unknown,
  packages: readonly WeddingPackage[],
): string[] {
  const publishedIds = new Set(packages.filter((pkg) => pkg.isPublished).map((pkg) => pkg.id));
  return normalizePublishedIds(rawIds, publishedIds);
}

export function toggleDishInBasket(
  dishIds: readonly string[],
  dishId: string,
  publishedDishIds: ReadonlySet<string>,
): string[] {
  return togglePublishedId(dishIds, dishId, publishedDishIds);
}

export function togglePackageInBasket(
  packageIds: readonly string[],
  packageId: string,
  publishedPackageIds: ReadonlySet<string>,
): string[] {
  return togglePublishedId(packageIds, packageId, publishedPackageIds);
}

export function removeDishFromBasket(dishIds: readonly string[], dishId: string): string[] {
  return removeId(dishIds, dishId);
}

export function removePackageFromBasket(
  packageIds: readonly string[],
  packageId: string,
): string[] {
  return removeId(packageIds, packageId);
}

export function resolveBasketDishes(
  dishIds: readonly string[],
  dishes: readonly Dish[],
  categories: readonly Category[],
): BasketDishItem[] {
  const publishedDishById = indexPublishedDishes(dishes);
  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  const seen = new Set<string>();
  const resolved: BasketDishItem[] = [];

  for (const dishId of dishIds) {
    if (seen.has(dishId)) {
      continue;
    }
    seen.add(dishId);
    const dish = publishedDishById.get(dishId);
    if (!dish) {
      continue;
    }
    resolved.push({
      dish,
      categoryName: categoryNameById.get(dish.categoryId),
    });
  }

  return resolved;
}

export function resolveBasketPackages(
  packageIds: readonly string[],
  packages: readonly WeddingPackage[],
  dishes: readonly Dish[],
): ResolvedWeddingPackage[] {
  const publishedPackages = resolvePublishedPackages(packages, dishes);
  const packageById = new Map<string, ResolvedWeddingPackage>();
  for (const pkg of publishedPackages) {
    if (!packageById.has(pkg.id)) {
      packageById.set(pkg.id, pkg);
    }
  }

  const seen = new Set<string>();
  const resolved: ResolvedWeddingPackage[] = [];
  for (const packageId of packageIds) {
    if (seen.has(packageId)) {
      continue;
    }
    seen.add(packageId);
    const pkg = packageById.get(packageId);
    if (pkg) {
      resolved.push(pkg);
    }
  }

  return resolved;
}

export function formatSelectionCountLabel(dishCount: number, packageCount: number): string {
  const safeDishCount = Math.max(0, dishCount);
  const safePackageCount = Math.max(0, packageCount);

  if (safePackageCount > 0 && safeDishCount > 0) {
    return `${toKhmerDigits(safePackageCount)} ឈុត • ${toKhmerDigits(safeDishCount)} មុខ`;
  }
  if (safePackageCount > 0) {
    return `${toKhmerDigits(safePackageCount)} ឈុត`;
  }
  if (safeDishCount > 0) {
    return `${toKhmerDigits(safeDishCount)} មុខ`;
  }
  return '០ មុខ';
}

export function formatBasketAsText(
  items: readonly BasketDishItem[],
  shopInfo: ShopInfo,
  selectedPackages: readonly ResolvedWeddingPackage[] = [],
): string {
  if (items.length === 0 && selectedPackages.length === 0) {
    return '';
  }

  const countLabel = formatSelectionCountLabel(items.length, selectedPackages.length);
  const lines = [`បញ្ជីមុខម្ហូបដែលបានរើស — ${shopInfo.shopName}`, `សរុប៖ ${countLabel}`];

  if (selectedPackages.length > 0) {
    lines.push('', 'ឈុតម្ហូបរោងការដែលបានរើស៖');
    selectedPackages.forEach((pkg, pkgIndex) => {
      lines.push(
        `${toKhmerDigits(pkgIndex + 1)}. ${pkg.name} (${toKhmerDigits(pkg.dishes.length)} មុខ)`,
      );
      pkg.dishes.forEach((dish, dishIndex) => {
        lines.push(`   - ${toKhmerDigits(dishIndex + 1)}. ${dish.name}`);
      });
    });
  }

  if (items.length > 0) {
    if (selectedPackages.length > 0) {
      lines.push('', 'មុខម្ហូបរើសបន្ថែម៖');
    } else {
      lines.push('');
    }
    items.forEach((item, index) => {
      const categorySuffix = item.categoryName ? ` (${item.categoryName})` : '';
      lines.push(`${toKhmerDigits(index + 1)}. ${item.dish.name}${categorySuffix}`);
    });
  }

  return lines.join('\n');
}
