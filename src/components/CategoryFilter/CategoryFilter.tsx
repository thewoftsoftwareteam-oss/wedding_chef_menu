import { useCallback, useEffect, useRef, type MouseEvent, type RefObject } from 'react';
import type { Category } from '../../types/menu';
import styles from './CategoryFilter.module.css';

type CategoryFilterProps = {
  categories: readonly Category[];
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  scrollSpyCategoryId?: string | null;
  allCategoryId?: string;
  allLabel?: string;
  allButtonRef?: RefObject<HTMLButtonElement>;
};

function prefersReducedMotion(): boolean {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

// Keep centering strictly horizontal inside the chip strip so vertical page scroll is never disturbed.
export function centerChipHorizontally(
  listEl: HTMLElement | null,
  chipEl: HTMLElement | null,
): void {
  if (!listEl || !chipEl || listEl.scrollWidth <= listEl.clientWidth) {
    return;
  }

  const maxScrollLeft = listEl.scrollWidth - listEl.clientWidth;
  const listRect = listEl.getBoundingClientRect();
  const chipRect = chipEl.getBoundingClientRect();
  const rawTargetLeft =
    listEl.scrollLeft +
    (chipRect.left - listRect.left) +
    chipRect.width / 2 -
    listEl.clientWidth / 2;
  const targetLeft = Math.min(maxScrollLeft, Math.max(0, rawTargetLeft));

  if (Math.abs(targetLeft - listEl.scrollLeft) < 1) {
    return;
  }

  if (typeof listEl.scrollTo === 'function') {
    listEl.scrollTo({
      left: targetLeft,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
    return;
  }

  listEl.scrollLeft = targetLeft;
}

export function CategoryFilter({
  categories,
  activeCategoryId,
  onSelectCategory,
  scrollSpyCategoryId = null,
  allCategoryId = 'all',
  allLabel = 'ទាំងអស់',
  allButtonRef,
}: CategoryFilterProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const internalAllButtonRef = useRef<HTMLButtonElement>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const resolvedAllButtonRef = allButtonRef ?? internalAllButtonRef;

  const setChipRef = useCallback((categoryId: string, node: HTMLButtonElement | null) => {
    if (node) {
      chipRefs.current.set(categoryId, node);
    } else {
      chipRefs.current.delete(categoryId);
    }
  }, []);

  const matchedScrollSpyId =
    activeCategoryId === allCategoryId &&
    scrollSpyCategoryId &&
    categories.some((category) => category.id === scrollSpyCategoryId)
      ? scrollSpyCategoryId
      : null;

  const highlightedChipId = matchedScrollSpyId ?? activeCategoryId;

  useEffect(() => {
    const chipEl =
      highlightedChipId === allCategoryId
        ? resolvedAllButtonRef.current
        : (chipRefs.current.get(highlightedChipId) ?? null);
    centerChipHorizontally(listRef.current, chipEl);
  }, [highlightedChipId, categories, allCategoryId, resolvedAllButtonRef]);

  function handleChipClick(categoryId: string, event: MouseEvent<HTMLButtonElement>) {
    onSelectCategory(categoryId);
    centerChipHorizontally(listRef.current, event.currentTarget);
  }

  return (
    <nav className={styles.nav} aria-label="ប្រភេទមុខម្ហូប">
      <div ref={listRef} className={styles.list}>
        <button
          ref={resolvedAllButtonRef}
          type="button"
          className={styles.chip}
          aria-pressed={activeCategoryId === allCategoryId}
          data-filter-subdued={matchedScrollSpyId !== null ? 'true' : undefined}
          onClick={(event) => handleChipClick(allCategoryId, event)}
        >
          {allLabel}
        </button>
        {categories.map((category) => {
          const isScrollActive = matchedScrollSpyId === category.id;
          return (
            <button
              key={category.id}
              ref={(node) => setChipRef(category.id, node)}
              type="button"
              className={styles.chip}
              aria-pressed={activeCategoryId === category.id}
              aria-current={isScrollActive ? 'location' : undefined}
              data-scroll-active={isScrollActive ? 'true' : undefined}
              onClick={(event) => handleChipClick(category.id, event)}
            >
              {category.name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
