import { toKhmerDigits } from '../../utils/khmer';
import { CategoryIcon } from './CategoryIcon';
import styles from './CategorySectionHeader.module.css';

type CategorySectionHeaderProps = {
  categoryId: string;
  title: string;
  dishCount: number;
  headingId?: string;
};

export function CategorySectionHeader({
  categoryId,
  title,
  dishCount,
  headingId,
}: CategorySectionHeaderProps) {
  const safeCount = Math.max(0, Math.trunc(dishCount));

  return (
    <div className={styles.header}>
      <span className={styles.iconBadge} aria-hidden="true">
        <CategoryIcon categoryId={categoryId} className={styles.icon} />
      </span>
      <div className={styles.textGroup}>
        <h3 id={headingId} className={styles.title}>
          {title}
        </h3>
        <p className={styles.count}>{toKhmerDigits(safeCount)} មុខ</p>
      </div>
    </div>
  );
}
