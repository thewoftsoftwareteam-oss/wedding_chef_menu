import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import {
  normalizeBasketDishIds,
  normalizeBasketPackageIds,
  removeDishFromBasket,
  removePackageFromBasket,
  resolveBasketDishes,
  resolveBasketPackages,
  toggleDishInBasket,
  togglePackageInBasket,
} from './basketLogic';
import { loadBasketSelection, saveBasketSelection } from './basketStorage';

export function useSelectionBasket(
  dishes: readonly Dish[],
  categories: readonly Category[],
  packages: readonly WeddingPackage[] = [],
) {
  const [selection, setSelection] = useState<{ dishIds: string[]; packageIds: string[] }>(() =>
    loadBasketSelection(dishes, packages),
  );

  const publishedDishIds = useMemo(
    () => new Set(dishes.filter((dish) => dish.isPublished).map((dish) => dish.id)),
    [dishes],
  );

  const publishedPackageIds = useMemo(
    () => new Set(packages.filter((pkg) => pkg.isPublished).map((pkg) => pkg.id)),
    [packages],
  );

  const validDishIds = useMemo(
    () => normalizeBasketDishIds(selection.dishIds, dishes),
    [selection.dishIds, dishes],
  );

  const validPackageIds = useMemo(
    () => normalizeBasketPackageIds(selection.packageIds, packages),
    [selection.packageIds, packages],
  );

  const selectedIdSet = useMemo(() => new Set(validDishIds), [validDishIds]);
  const selectedPackageIdSet = useMemo(() => new Set(validPackageIds), [validPackageIds]);

  const resolvedItems = useMemo(
    () => resolveBasketDishes(validDishIds, dishes, categories),
    [validDishIds, dishes, categories],
  );

  const resolvedPackages = useMemo(
    () => resolveBasketPackages(validPackageIds, packages, dishes),
    [validPackageIds, packages, dishes],
  );

  useEffect(() => {
    saveBasketSelection({ dishIds: validDishIds, packageIds: validPackageIds });
  }, [validDishIds, validPackageIds]);

  const isDishSelected = useCallback(
    (dishId: string) => selectedIdSet.has(dishId),
    [selectedIdSet],
  );

  const isPackageSelected = useCallback(
    (packageId: string) => selectedPackageIdSet.has(packageId),
    [selectedPackageIdSet],
  );

  const toggleDish = useCallback(
    (dishId: string) => {
      setSelection((current) => ({
        ...current,
        dishIds: toggleDishInBasket(current.dishIds, dishId, publishedDishIds),
      }));
    },
    [publishedDishIds],
  );

  const togglePackage = useCallback(
    (packageId: string) => {
      setSelection((current) => ({
        ...current,
        packageIds: togglePackageInBasket(current.packageIds, packageId, publishedPackageIds),
      }));
    },
    [publishedPackageIds],
  );

  const removeDish = useCallback((dishId: string) => {
    setSelection((current) => ({
      ...current,
      dishIds: removeDishFromBasket(current.dishIds, dishId),
    }));
  }, []);

  const removePackage = useCallback((packageId: string) => {
    setSelection((current) => ({
      ...current,
      packageIds: removePackageFromBasket(current.packageIds, packageId),
    }));
  }, []);

  const clearBasket = useCallback(() => {
    setSelection({ dishIds: [], packageIds: [] });
  }, []);

  return {
    selectedDishIds: validDishIds,
    selectedIdSet,
    resolvedItems,
    selectedPackageIds: validPackageIds,
    selectedPackageIdSet,
    resolvedPackages,
    selectedCount: resolvedItems.length + resolvedPackages.length,
    isDishSelected,
    isPackageSelected,
    toggleDish,
    togglePackage,
    removeDish,
    removePackage,
    clearBasket,
  };
}
