import { formatSelectionCountLabel } from './basketLogic';
import styles from './BasketFloatingButton.module.css';

type BasketFloatingButtonProps = {
  count?: number;
  dishCount?: number;
  packageCount?: number;
  onOpen: (triggerElement: HTMLButtonElement) => void;
};

export function BasketFloatingButton({
  count,
  dishCount,
  packageCount,
  onOpen,
}: BasketFloatingButtonProps) {
  const resolvedDishCount = dishCount ?? count ?? 0;
  const resolvedPackageCount = packageCount ?? 0;
  const totalCount = resolvedDishCount + resolvedPackageCount;

  if (totalCount <= 0) {
    return null;
  }

  const countLabel = formatSelectionCountLabel(resolvedDishCount, resolvedPackageCount);

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={(event) => onOpen(event.currentTarget)}
        aria-label={`មើលកន្ត្រកម្ហូប (${countLabel})`}
      >
        <span>មើលកន្ត្រក</span>
        <span className={styles.badge}>{countLabel}</span>
      </button>
    </div>
  );
}
