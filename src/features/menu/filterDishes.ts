import type { Category, Dish } from '../../types/menu';

export const ALL_CATEGORY_ID = 'all';

export function getPublishedCategories(categories: readonly Category[]): Category[] {
  return [...categories].sort((a, b) => a.order - b.order);
}

export function getPublishedDishes(dishes: readonly Dish[]): Dish[] {
  return dishes.filter((dish) => dish.isPublished).sort((a, b) => a.order - b.order);
}

export function filterDishesByCategory(dishes: readonly Dish[], categoryId: string): Dish[] {
  const published = getPublishedDishes(dishes);
  if (categoryId === ALL_CATEGORY_ID) {
    return published;
  }
  return published.filter((dish) => dish.categoryId === categoryId);
}
