import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CategoryFilter } from '../../components/CategoryFilter/CategoryFilter';
import { CategorySectionHeader } from '../../components/CategorySectionHeader/CategorySectionHeader';
import { DishCard } from '../../components/DishCard/DishCard';
import { DishDialog } from '../../components/DishDialog/DishDialog';
import { SearchInput } from '../../components/SearchInput/SearchInput';
import type { Category, Dish } from '../../types/menu';
import { useDialogReturnFocus } from '../../utils/useDialogReturnFocus';
import {
  ALL_CATEGORY_ID,
  filterDishes,
  getPublishedCategories,
  groupDishesByCategory,
  normalizeSearchQuery,
} from './filterDishes';
import {
  resolveScrollSpyCategoryId,
  type CategorySectionRect,
} from './categoryScrollSpy';
import styles from './MenuSection.module.css';

type MenuSectionProps = {
  categories: readonly Category[];
  dishes: readonly Dish[];
  fallbackImage?: string;
  selectedDishIds?: ReadonlySet<string>;
  onToggleDish?: (dishId: string) => void;
};

const EAGER_CARD_COUNT = 4;

function readAppbarStickyOffset(): number {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return 0;
  }
  const root = document.documentElement;
  const raw =
    root.style.getPropertyValue('--appbar-sticky-offset').trim() ||
    window.getComputedStyle(root).getPropertyValue('--appbar-sticky-offset').trim();
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : 0;
}

export function MenuSection({
  categories,
  dishes,
  fallbackImage = '/images/fallback.webp',
  selectedDishIds,
  onToggleDish,
}: MenuSectionProps) {
  const headingIdPrefix = useId();
  const [activeCategoryId, setActiveCategoryId] = useState<string>(ALL_CATEGORY_ID);
  const [scrollSpyCategoryId, setScrollSpyCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewTransitionId, setViewTransitionId] = useState(0);
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const [isStickyEnabled, setIsStickyEnabled] = useState(true);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const stickyControlsRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const allCategoryButtonRef = useRef<HTMLButtonElement>(null);
  const sectionRefs = useRef(new Map<string, HTMLElement>());
  const pendingCategoryScrollRef = useRef(false);

  const setSectionRef = useCallback((categoryId: string, node: HTMLElement | null) => {
    if (node) {
      sectionRefs.current.set(categoryId, node);
    } else {
      sectionRefs.current.delete(categoryId);
    }
  }, []);
  const {
    selectedItem: selectedDish,
    open: handleOpenDetail,
    close: handleCloseDetail,
  } = useDialogReturnFocus<Dish>();

  useEffect(() => {
    const controlsEl = stickyControlsRef.current;
    const rootEl = document.documentElement;
    const rootStyle = rootEl.style;
    if (!controlsEl) {
      return;
    }

    let lastAppbarOffset = readAppbarStickyOffset();

    const updateStickyState = () => {
      const viewportHeight = window.innerHeight;
      const controlsHeight = controlsEl.getBoundingClientRect().height;
      const appbarOffset = readAppbarStickyOffset();
      lastAppbarOffset = appbarOffset;
      const fitsComfortably =
        viewportHeight > 480 &&
        controlsHeight <= viewportHeight * 0.34 &&
        appbarOffset + controlsHeight <= viewportHeight * 0.44;
      setIsStickyEnabled(fitsComfortably);
      const activeStickyBottom =
        (fitsComfortably && controlsHeight > 0 ? Math.ceil(controlsHeight) : 0) + appbarOffset;
      if (activeStickyBottom > 0) {
        rootStyle.setProperty('--menu-sticky-offset', `${activeStickyBottom + 12}px`);
      } else {
        rootStyle.setProperty('--menu-sticky-offset', '0px');
      }
    };

    updateStickyState();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(updateStickyState) : null;
    resizeObserver?.observe(controlsEl);

    const styleObserver =
      typeof MutationObserver === 'function'
        ? new MutationObserver(() => {
            const nextAppbarOffset = readAppbarStickyOffset();
            if (nextAppbarOffset !== lastAppbarOffset) {
              updateStickyState();
            }
          })
        : null;
    styleObserver?.observe(rootEl, { attributes: true, attributeFilter: ['style'] });

    window.addEventListener('resize', updateStickyState);

    return () => {
      resizeObserver?.disconnect();
      styleObserver?.disconnect();
      window.removeEventListener('resize', updateStickyState);
      rootStyle.removeProperty('--menu-sticky-offset');
    };
  }, []);

  const sortedCategories = useMemo(() => getPublishedCategories(categories), [categories]);

  const categoryNameById = useMemo(
    () => new Map(sortedCategories.map((category) => [category.id, category.name])),
    [sortedCategories],
  );

  const dishById = useMemo(
    () => new Map(dishes.map((dish) => [dish.id, dish])),
    [dishes],
  );

  const hasActiveSearch = normalizeSearchQuery(searchQuery).length > 0;

  const visibleDishes = useMemo(
    () => filterDishes({ dishes, categoryId: activeCategoryId, searchQuery }),
    [dishes, activeCategoryId, searchQuery],
  );

  const groupedDishes = useMemo(
    () => groupDishesByCategory(visibleDishes, sortedCategories),
    [visibleDishes, sortedCategories],
  );

  const effectiveScrollSpyCategoryId =
    activeCategoryId === ALL_CATEGORY_ID && groupedDishes.length > 0
      ? scrollSpyCategoryId
      : null;

  useEffect(() => {
    if (activeCategoryId !== ALL_CATEGORY_ID || groupedDishes.length === 0) {
      setScrollSpyCategoryId((prev) => (prev === null ? prev : null));
      return;
    }

    const evaluateScrollSpy = () => {
      if (typeof window === 'undefined') {
        return;
      }

      const sections: CategorySectionRect[] = [];
      for (const group of groupedDishes) {
        const sectionEl = sectionRefs.current.get(group.category.id);
        if (!sectionEl) {
          continue;
        }
        const rect = sectionEl.getBoundingClientRect();
        sections.push({
          categoryId: group.category.id,
          top: rect.top,
          bottom: rect.bottom,
          height: rect.height,
        });
      }

      const stickyEl = stickyControlsRef.current;
      const stickyHeight = stickyEl ? stickyEl.getBoundingClientRect().height : 0;
      const appbarOffset = readAppbarStickyOffset();
      let stickyBottom = appbarOffset;
      let activationY = appbarOffset + 48;

      if (isStickyEnabled && stickyEl && stickyHeight > 0) {
        const computedTop = Number.parseFloat(window.getComputedStyle(stickyEl).top);
        const pinnedTop =
          Number.isFinite(computedTop) && computedTop >= 0 ? computedTop : appbarOffset;
        stickyBottom = pinnedTop + stickyHeight;
        activationY = stickyBottom + 32;
      }

      const nextCategoryId = resolveScrollSpyCategoryId({
        sections,
        activationY,
        stickyBottom,
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
        scrollHeight: Math.max(
          document.documentElement?.scrollHeight ?? 0,
          document.body?.scrollHeight ?? 0,
        ),
      });

      setScrollSpyCategoryId((prev) => (prev === nextCategoryId ? prev : nextCategoryId));
    };

    evaluateScrollSpy();

    let rafId: number | null = null;
    const scheduleEvaluate = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        evaluateScrollSpy();
      });
    };

    window.addEventListener('scroll', scheduleEvaluate, { passive: true });
    window.addEventListener('resize', scheduleEvaluate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleEvaluate);
      window.removeEventListener('resize', scheduleEvaluate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [activeCategoryId, groupedDishes, isStickyEnabled]);

  const eagerDishIds = useMemo(() => {
    const ids = new Set<string>();
    for (const group of groupedDishes) {
      for (const dish of group.dishes) {
        if (ids.size >= EAGER_CARD_COUNT) {
          return ids;
        }
        ids.add(dish.id);
      }
    }
    return ids;
  }, [groupedDishes]);

  useLayoutEffect(() => {
    if (!pendingCategoryScrollRef.current) {
      return;
    }
    pendingCategoryScrollRef.current = false;

    if (
      typeof window === 'undefined' ||
      typeof window.scrollTo !== 'function' ||
      !isStickyEnabled
    ) {
      return;
    }

    const stickyEl = stickyControlsRef.current;
    const resultsEl = resultsRef.current;
    if (!stickyEl || !resultsEl) {
      return;
    }

    const stickyRect = stickyEl.getBoundingClientRect();
    const resultsRect = resultsEl.getBoundingClientRect();
    const computedTop = Number.parseFloat(window.getComputedStyle(stickyEl).top);
    const pinnedTop =
      Number.isFinite(computedTop) && computedTop >= 0 ? computedTop : readAppbarStickyOffset();
    const pinnedBottom = pinnedTop + stickyRect.height;

    if (
      stickyRect.height > 0 &&
      stickyRect.top <= pinnedTop + 1 &&
      resultsRect.top < pinnedBottom - 8
    ) {
      window.scrollTo({
        top: Math.max(0, Math.round(window.scrollY + resultsRect.top - pinnedBottom - 12)),
        behavior: 'auto',
      });
    }
  }, [activeCategoryId, isStickyEnabled, viewTransitionId]);

  const handleSelectCategory = useCallback(
    (nextCategoryId: string) => {
      if (
        nextCategoryId === ALL_CATEGORY_ID &&
        activeCategoryId === ALL_CATEGORY_ID &&
        effectiveScrollSpyCategoryId !== null
      ) {
        if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
          const headingEl = headingRef.current;
          if (headingEl) {
            const headingRect = headingEl.getBoundingClientRect();
            const targetTop = Math.max(
              0,
              Math.round(window.scrollY + headingRect.top - (readAppbarStickyOffset() + 12)),
            );
            const reducedMotion = Boolean(
              window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,
            );
            window.scrollTo({
              top: targetTop,
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
          }
        }
        return;
      }

      if (nextCategoryId === activeCategoryId) {
        return;
      }
      pendingCategoryScrollRef.current = true;
      setActiveCategoryId(nextCategoryId);
      setViewTransitionId((id) => id + 1);
    },
    [activeCategoryId, effectiveScrollSpyCategoryId],
  );

  const handleResetAllCategories = useCallback(() => {
    handleSelectCategory(ALL_CATEGORY_ID);
    allCategoryButtonRef.current?.focus({ preventScroll: true });
  }, [handleSelectCategory]);

  const handleSearchChange = useCallback(
    (nextQuery: string) => {
      const prevEmpty = groupedDishes.length === 0;
      const nextVisible = filterDishes({
        dishes,
        categoryId: activeCategoryId,
        searchQuery: nextQuery,
      });
      const nextEmpty = groupDishesByCategory(nextVisible, sortedCategories).length === 0;
      const isClearing =
        normalizeSearchQuery(searchQuery).length > 0 &&
        normalizeSearchQuery(nextQuery).length === 0;

      setSearchQuery(nextQuery);
      if (prevEmpty !== nextEmpty || isClearing) {
        setViewTransitionId((id) => id + 1);
      }
    },
    [activeCategoryId, dishes, groupedDishes.length, searchQuery, sortedCategories],
  );

  const handleClearSearch = useCallback(() => {
    if (normalizeSearchQuery(searchQuery).length > 0) {
      setViewTransitionId((id) => id + 1);
    }
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, [searchQuery]);

  const handleToggleSelect = useCallback(
    (dishId: string) => {
      if (!onToggleDish) {
        return;
      }
      const dish = dishById.get(dishId);
      const willSelect = !selectedDishIds?.has(dishId);
      onToggleDish(dishId);
      if (dish) {
        setSelectionAnnouncement(
          willSelect
            ? `បានរើស ${dish.name} ដាក់ក្នុងកន្ត្រក`
            : `បានដក ${dish.name} ចេញពីកន្ត្រក`,
        );
      }
    },
    [dishById, onToggleDish, selectedDishIds],
  );

  const selectedCategoryName = selectedDish
    ? categoryNameById.get(selectedDish.categoryId)
    : undefined;

  return (
    <section className={styles.section} aria-labelledby="menu-section-heading">
      <div className={styles.headerRow}>
        <h2 id="menu-section-heading" ref={headingRef} className={styles.heading}>
          មុខម្ហូបតាមប្រភេទ
        </h2>
        <p className={styles.count} aria-live="polite">
          {visibleDishes.length} មុខ
        </p>
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {selectionAnnouncement}
      </p>

      <div
        ref={stickyControlsRef}
        className={styles.stickyControls}
        data-sticky={isStickyEnabled ? 'true' : 'false'}
      >
        <SearchInput
          value={searchQuery}
          onChange={handleSearchChange}
          inputRef={searchInputRef}
        />

        <CategoryFilter
          categories={sortedCategories}
          activeCategoryId={activeCategoryId}
          scrollSpyCategoryId={effectiveScrollSpyCategoryId}
          onSelectCategory={handleSelectCategory}
          allCategoryId={ALL_CATEGORY_ID}
          allButtonRef={allCategoryButtonRef}
        />
      </div>

      <div
        key={viewTransitionId}
        ref={resultsRef}
        className={styles.resultsTransition}
        data-transition={viewTransitionId > 0 ? 'enter' : 'idle'}
      >
        {groupedDishes.length === 0 ? (
          <div className={styles.emptyState} role="status">
            {hasActiveSearch ? (
              <>
                <p className={styles.emptyText}>មិនមានមុខម្ហូបត្រូវនឹង «{searchQuery.trim()}»</p>
                <div className={styles.emptyActions}>
                  <button
                    type="button"
                    className={styles.resetButton}
                    onClick={handleClearSearch}
                  >
                    សម្អាតការស្វែងរក
                  </button>
                  {activeCategoryId !== ALL_CATEGORY_ID ? (
                    <button
                      type="button"
                      className={styles.resetButtonSecondary}
                      onClick={handleResetAllCategories}
                    >
                      បង្ហាញប្រភេទទាំងអស់
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className={styles.emptyText}>មិនមានម្ហូបក្នុងប្រភេទនេះ</p>
            )}
          </div>
        ) : (
          <div className={styles.categorySections}>
            {groupedDishes.map((group) => {
              const headingId = `${headingIdPrefix}-${group.category.id}`;
              return (
                <section
                  key={group.category.id}
                  ref={(node) => setSectionRef(group.category.id, node)}
                  className={styles.categorySection}
                  aria-labelledby={headingId}
                >
                  <CategorySectionHeader
                    categoryId={group.category.id}
                    title={group.category.name}
                    dishCount={group.dishes.length}
                    headingId={headingId}
                  />
                  <div className={styles.grid}>
                    {group.dishes.map((dish) => (
                      <DishCard
                        key={dish.id}
                        dish={dish}
                        fallbackImage={fallbackImage}
                        eager={eagerDishIds.has(dish.id)}
                        isSelected={selectedDishIds?.has(dish.id) ?? false}
                        onToggleSelect={onToggleDish ? handleToggleSelect : undefined}
                        onOpenDetail={handleOpenDetail}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <DishDialog
        dish={selectedDish}
        categoryName={selectedCategoryName}
        fallbackImage={fallbackImage}
        isSelected={selectedDish ? selectedDishIds?.has(selectedDish.id) ?? false : false}
        onToggleSelect={onToggleDish ? handleToggleSelect : undefined}
        onClose={handleCloseDetail}
      />
    </section>
  );
}
