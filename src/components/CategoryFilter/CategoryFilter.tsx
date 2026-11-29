import type { MouseEvent, RefObject } from 'react';
import type { Category } from '../../types/menu';
import styles from './CategoryFilter.module.css';

type CategoryFilterProps = {
  categories: readonly Category[];
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  allCategoryId?: string;
  allLabel?: string;
  allButtonRef?: RefObject<HTMLButtonElement>;
};

export function CategoryFilter({
  categories,
  activeCategoryId,
  onSelectCategory,
  allCategoryId = 'all',
  allLabel = 'ទាំងអស់',
  allButtonRef,
}: CategoryFilterProps) {
  function handleChipClick(categoryId: string, event: MouseEvent<HTMLButtonElement>) {
    onSelectCategory(categoryId);
    const button = event.currentTarget;
    if (typeof button.scrollIntoView === 'function') {
      const reducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      button.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }

  return (
    <nav className={styles.nav} aria-label="ប្រភេទមុខម្ហូប">
      <div className={styles.list}>
        <button
          ref={allButtonRef}
          type="button"
          className={styles.chip}
          aria-pressed={activeCategoryId === allCategoryId}
          onClick={(event) => handleChipClick(allCategoryId, event)}
        >
          {allLabel}
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={styles.chip}
            aria-pressed={activeCategoryId === category.id}
            onClick={(event) => handleChipClick(category.id, event)}
          >
            {category.name}
          </button>
        ))}
      </div>
    </nav>
  );
}
