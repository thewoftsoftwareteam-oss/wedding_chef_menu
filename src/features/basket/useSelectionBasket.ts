import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Category, Dish } from '../../types/menu';
import {
  normalizeBasketDishIds,
  removeDishFromBasket,
  resolveBasketDishes,
  toggleDishInBasket,
} from './basketLogic';
import { loadBasketDishIds, saveBasketDishIds } from './basketStorage';

export function useSelectionBasket(dishes: readonly Dish[], categories: readonly Category[]) {
  const [selectedDishIds, setSelectedDishIds] = useState<string[]>(() => loadBasketDishIds(dishes));

  const publishedDishIds = useMemo(
    () => new Set(dishes.filter((dish) => dish.isPublished).map((dish) => dish.id)),
    [dishes],
  );

  const validDishIds = useMemo(
    () => normalizeBasketDishIds(selectedDishIds, dishes),
    [selectedDishIds, dishes],
  );

  const selectedIdSet = useMemo(() => new Set(validDishIds), [validDishIds]);

  const resolvedItems = useMemo(
    () => resolveBasketDishes(validDishIds, dishes, categories),
    [validDishIds, dishes, categories],
  );

  useEffect(() => {
    saveBasketDishIds(validDishIds);
  }, [validDishIds]);

  const isDishSelected = useCallback(
    (dishId: string) => selectedIdSet.has(dishId),
    [selectedIdSet],
  );

  const toggleDish = useCallback(
    (dishId: string) => {
      setSelectedDishIds((current) => toggleDishInBasket(current, dishId, publishedDishIds));
    },
    [publishedDishIds],
  );

  const removeDish = useCallback((dishId: string) => {
    setSelectedDishIds((current) => removeDishFromBasket(current, dishId));
  }, []);

  const clearBasket = useCallback(() => {
    setSelectedDishIds([]);
  }, []);

  return {
    selectedDishIds: validDishIds,
    selectedIdSet,
    resolvedItems,
    selectedCount: resolvedItems.length,
    isDishSelected,
    toggleDish,
    removeDish,
    clearBasket,
  };
}
