import type { Category, Dish, ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';

export type BasketDishItem = {
  dish: Dish;
  categoryName?: string;
};

export function normalizeBasketDishIds(rawIds: unknown, dishes: readonly Dish[]): string[] {
  if (!Array.isArray(rawIds)) {
    return [];
  }

  const publishedIds = new Set(dishes.filter((dish) => dish.isPublished).map((dish) => dish.id));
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

export function toggleDishInBasket(
  dishIds: readonly string[],
  dishId: string,
  publishedDishIds: ReadonlySet<string>,
): string[] {
  if (dishIds.includes(dishId)) {
    return dishIds.filter((id) => id !== dishId);
  }
  if (!publishedDishIds.has(dishId)) {
    return [...dishIds];
  }
  return [...dishIds, dishId];
}

export function removeDishFromBasket(dishIds: readonly string[], dishId: string): string[] {
  return dishIds.filter((id) => id !== dishId);
}

export function resolveBasketDishes(
  dishIds: readonly string[],
  dishes: readonly Dish[],
  categories: readonly Category[],
): BasketDishItem[] {
  const publishedDishById = new Map<string, Dish>();
  for (const dish of dishes) {
    if (dish.isPublished && !publishedDishById.has(dish.id)) {
      publishedDishById.set(dish.id, dish);
    }
  }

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

export function formatBasketAsText(items: readonly BasketDishItem[], shopInfo: ShopInfo): string {
  if (items.length === 0) {
    return '';
  }

  const lines = [
    `បញ្ជីមុខម្ហូបដែលបានរើស — ${shopInfo.shopName}`,
    `សរុប៖ ${toKhmerDigits(items.length)} មុខ`,
    '',
    ...items.map((item, index) => {
      const categorySuffix = item.categoryName ? ` (${item.categoryName})` : '';
      return `${toKhmerDigits(index + 1)}. ${item.dish.name}${categorySuffix}`;
    }),
  ];

  return lines.join('\n');
}
