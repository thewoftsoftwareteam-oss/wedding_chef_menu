import type { Dish, WeddingPackage } from '../../types/menu';

export type ResolvedWeddingPackage = Omit<WeddingPackage, 'dishIds'> & {
  dishes: Dish[];
};

export function indexPublishedDishes(dishes: readonly Dish[]): Map<string, Dish> {
  const publishedDishById = new Map<string, Dish>();
  for (const dish of dishes) {
    if (dish.isPublished && !publishedDishById.has(dish.id)) {
      publishedDishById.set(dish.id, dish);
    }
  }
  return publishedDishById;
}

export function resolveWeddingPackage(
  pkg: WeddingPackage,
  publishedDishById: ReadonlyMap<string, Dish>,
): ResolvedWeddingPackage {
  const { dishIds, ...pkgRest } = pkg;
  const seen = new Set<string>();
  const resolvedDishes: Dish[] = [];
  for (const dishId of dishIds) {
    if (seen.has(dishId)) {
      continue;
    }
    seen.add(dishId);
    const dish = publishedDishById.get(dishId);
    if (dish) {
      resolvedDishes.push(dish);
    }
  }
  return {
    ...pkgRest,
    dishes: resolvedDishes,
  };
}

export function resolvePublishedPackages(
  packages: readonly WeddingPackage[],
  dishes: readonly Dish[],
): ResolvedWeddingPackage[] {
  const publishedDishById = indexPublishedDishes(dishes);

  return packages
    .filter((pkg) => pkg.isPublished)
    .sort((a, b) => a.order - b.order)
    .map((pkg) => resolveWeddingPackage(pkg, publishedDishById));
}
