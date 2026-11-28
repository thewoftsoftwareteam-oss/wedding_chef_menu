import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

export function MenuSection({
  categories,
  dishes,
  fallbackImage = '/images/fallback.webp',
  selectedDishIds,
  onToggleDish,
}: MenuSectionProps) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>(ALL_CATEGORY_ID);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const [isStickyEnabled, setIsStickyEnabled] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const stickyControlsRef = useRef<HTMLDivElement>(null);
  const {
    selectedItem: selectedDish,
    open: handleOpenDetail,
    close: handleCloseDetail,
  } = useDialogReturnFocus<Dish>();

  useEffect(() => {
    const controlsEl = stickyControlsRef.current;
    const rootStyle = document.documentElement.style;
    if (!controlsEl) {
      return;
    }

    const updateStickyState = () => {
      const viewportHeight = window.innerHeight;
      const controlsHeight = controlsEl.getBoundingClientRect().height;
      const fitsComfortably =
        viewportHeight > 480 && controlsHeight <= viewportHeight * 0.34;
      setIsStickyEnabled(fitsComfortably);
      if (fitsComfortably && controlsHeight > 0) {
        rootStyle.setProperty('--menu-sticky-offset', `${Math.ceil(controlsHeight) + 12}px`);
      } else {
        rootStyle.setProperty('--menu-sticky-offset', '0px');
      }
    };

    updateStickyState();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(updateStickyState) : null;
    resizeObserver?.observe(controlsEl);
    window.addEventListener('resize', updateStickyState);

    return () => {
      resizeObserver?.disconnect();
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

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);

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
            ? `បានរើស ${dish.name} ដាក់ក្នុងកន្រ្តក`
            : `បានដក ${dish.name} ចេញពីកន្រ្តក`,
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
          onChange={setSearchQuery}
          inputRef={searchInputRef}
        />

        <CategoryFilter
          categories={sortedCategories}
          activeCategoryId={activeCategoryId}
          onSelectCategory={setActiveCategoryId}
          allCategoryId={ALL_CATEGORY_ID}
        />
      </div>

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
                    onClick={() => setActiveCategoryId(ALL_CATEGORY_ID)}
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
