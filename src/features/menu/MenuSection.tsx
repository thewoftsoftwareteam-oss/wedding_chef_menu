import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CategoryFilter } from '../../components/CategoryFilter/CategoryFilter';
import { DishCard } from '../../components/DishCard/DishCard';
import { DishDialog } from '../../components/DishDialog/DishDialog';
import { SearchInput } from '../../components/SearchInput/SearchInput';
import type { Category, Dish } from '../../types/menu';
import { useDialogReturnFocus } from '../../utils/useDialogReturnFocus';
import {
  ALL_CATEGORY_ID,
  filterDishes,
  getPublishedCategories,
  normalizeSearchQuery,
} from './filterDishes';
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
  const [activeCategoryId, setActiveCategoryId] = useState<string>(ALL_CATEGORY_ID);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewTransitionId, setViewTransitionId] = useState(0);
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const [isStickyEnabled, setIsStickyEnabled] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const stickyControlsRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const allCategoryButtonRef = useRef<HTMLButtonElement>(null);
  const pendingCategoryScrollRef = useRef(false);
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
      if (nextCategoryId === activeCategoryId) {
        return;
      }
      pendingCategoryScrollRef.current = true;
      setActiveCategoryId(nextCategoryId);
      setViewTransitionId((id) => id + 1);
    },
    [activeCategoryId],
  );

  const handleResetAllCategories = useCallback(() => {
    handleSelectCategory(ALL_CATEGORY_ID);
    allCategoryButtonRef.current?.focus({ preventScroll: true });
  }, [handleSelectCategory]);

  const handleSearchChange = useCallback(
    (nextQuery: string) => {
      const prevEmpty = visibleDishes.length === 0;
      const nextEmpty =
        filterDishes({ dishes, categoryId: activeCategoryId, searchQuery: nextQuery }).length === 0;
      const isClearing =
        normalizeSearchQuery(searchQuery).length > 0 &&
        normalizeSearchQuery(nextQuery).length === 0;

      setSearchQuery(nextQuery);
      if (prevEmpty !== nextEmpty || isClearing) {
        setViewTransitionId((id) => id + 1);
      }
    },
    [activeCategoryId, dishes, searchQuery, visibleDishes.length],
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
        <h2 id="menu-section-heading" className={styles.heading}>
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
        {visibleDishes.length === 0 ? (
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
          <div className={styles.grid}>
            {visibleDishes.map((dish, index) => (
              <DishCard
                key={dish.id}
                dish={dish}
                fallbackImage={fallbackImage}
                eager={index < EAGER_CARD_COUNT}
                isSelected={selectedDishIds?.has(dish.id) ?? false}
                onToggleSelect={onToggleDish ? handleToggleSelect : undefined}
                onOpenDetail={handleOpenDetail}
              />
            ))}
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
