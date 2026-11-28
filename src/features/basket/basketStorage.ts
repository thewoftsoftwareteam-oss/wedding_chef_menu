import type { Dish, SelectionBasket } from '../../types/menu';
import { normalizeBasketDishIds } from './basketLogic';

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

export function loadBasketDishIds(dishes: readonly Dish[], storage?: StorageLike): string[] {
  const target = getSafeStorage(storage);
  if (!target) {
    return [];
  }

  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('dishIds' in parsed)) {
      return [];
    }

    const rawDishIds = (parsed as { dishIds: unknown }).dishIds;
    const normalized = normalizeBasketDishIds(rawDishIds, dishes);

    // Prune stale/unpublished IDs persisted from earlier builds cleanly on load.
    if (
      !Array.isArray(rawDishIds) ||
      normalized.length !== rawDishIds.length ||
      Object.keys(parsed).length !== 1
    ) {
      saveBasketDishIds(normalized, target);
    }

    return normalized;
  } catch {
    return [];
  }
}

export function saveBasketDishIds(dishIds: readonly string[], storage?: StorageLike): void {
  const target = getSafeStorage(storage);
  if (!target) {
    return;
  }

  try {
    const payload: SelectionBasket = { dishIds: [...dishIds] };
    target.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage writes can fail in private browsing or quota-restricted environments.
  }
}
