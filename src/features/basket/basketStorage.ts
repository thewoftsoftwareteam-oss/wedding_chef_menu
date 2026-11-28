import type { Dish, SelectionBasket, WeddingPackage } from '../../types/menu';
import { normalizeBasketDishIds, normalizeBasketPackageIds } from './basketLogic';

export const STORAGE_KEY = 'wedding-chef-menu:basket:v1';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function getSafeStorage(storage?: StorageLike): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadBasketSelection(
  dishes: readonly Dish[],
  packages: readonly WeddingPackage[],
  storage?: StorageLike,
): { dishIds: string[]; packageIds: string[] } {
  const target = getSafeStorage(storage);
  if (!target) {
    return { dishIds: [], packageIds: [] };
  }

  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) {
      return { dishIds: [], packageIds: [] };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { dishIds: [], packageIds: [] };
    }

    const hasDishIds = 'dishIds' in parsed;
    const hasPackageIds = 'packageIds' in parsed;
    if (!hasDishIds && !hasPackageIds) {
      return { dishIds: [], packageIds: [] };
    }

    const record = parsed as { dishIds?: unknown; packageIds?: unknown };
    const dishIds = normalizeBasketDishIds(record.dishIds, dishes);
    const packageIds = normalizeBasketPackageIds(record.packageIds, packages);

    const hasExtraKeys = Object.keys(parsed).some(
      (key) => key !== 'dishIds' && key !== 'packageIds',
    );
    const needsDishCleanup =
      !hasDishIds || !Array.isArray(record.dishIds) || dishIds.length !== record.dishIds.length;
    const needsPackageCleanup =
      hasPackageIds &&
      (!Array.isArray(record.packageIds) ||
        packageIds.length !== record.packageIds.length ||
        packageIds.length === 0);

    // Prune stale/unpublished IDs, empty packageIds, and any extra keys cleanly on load.
    if (hasExtraKeys || needsDishCleanup || needsPackageCleanup) {
      saveBasketSelection({ dishIds, packageIds }, target);
    }

    return { dishIds, packageIds };
  } catch {
    return { dishIds: [], packageIds: [] };
  }
}

export function saveBasketSelection(
  selection: { dishIds: readonly string[]; packageIds?: readonly string[] },
  storage?: StorageLike,
): void {
  const target = getSafeStorage(storage);
  if (!target) {
    return;
  }

  try {
    const payload: SelectionBasket = { dishIds: [...selection.dishIds] };
    if (selection.packageIds && selection.packageIds.length > 0) {
      payload.packageIds = [...selection.packageIds];
    }
    target.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage writes can fail in private browsing or quota-restricted environments.
  }
}

export function loadBasketDishIds(dishes: readonly Dish[], storage?: StorageLike): string[] {
  return loadBasketSelection(dishes, [], storage).dishIds;
}

export function saveBasketDishIds(dishIds: readonly string[], storage?: StorageLike): void {
  saveBasketSelection({ dishIds }, storage);
}
