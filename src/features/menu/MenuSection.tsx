import { useCallback, useMemo, useState } from 'react';
import { CategoryFilter } from '../../components/CategoryFilter/CategoryFilter';
import { DishCard } from '../../components/DishCard/DishCard';
import { DishDialog } from '../../components/DishDialog/DishDialog';
import type { Category, Dish } from '../../types/menu';
import { useDialogReturnFocus } from '../../utils/useDialogReturnFocus';
import {
  ALL_CATEGORY_ID,
  filterDishesByCategory,
  getPublishedCategories,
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
  const [selectionAnnouncement, setSelectionAnnouncement] = useState('');
  const {
    selectedItem: selectedDish,
    open: handleOpenDetail,
    close: handleCloseDetail,
  } = useDialogReturnFocus<Dish>();

  const sortedCategories = useMemo(() => getPublishedCategories(categories), [categories]);

  const categoryNameById = useMemo(
    () => new Map(sortedCategories.map((category) => [category.id, category.name])),
    [sortedCategories],
  );

  const dishById = useMemo(
    () => new Map(dishes.map((dish) => [dish.id, dish])),
    [dishes],
  );

  const visibleDishes = useMemo(
    () => filterDishesByCategory(dishes, activeCategoryId),
    [dishes, activeCategoryId],
  );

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

      <CategoryFilter
        categories={sortedCategories}
        activeCategoryId={activeCategoryId}
        onSelectCategory={setActiveCategoryId}
        allCategoryId={ALL_CATEGORY_ID}
      />

      {visibleDishes.length === 0 ? (
        <div className={styles.emptyState} role="status">
          <p className={styles.emptyText}>មិនមានម្ហូបក្នុងប្រភេទនេះ</p>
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
