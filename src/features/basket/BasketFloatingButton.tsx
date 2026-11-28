import { toKhmerDigits } from '../../utils/khmer';
import styles from './BasketFloatingButton.module.css';

type BasketFloatingButtonProps = {
  count: number;
  onOpen: (triggerElement: HTMLButtonElement) => void;
};

export function BasketFloatingButton({ count, onOpen }: BasketFloatingButtonProps) {
  if (count <= 0) {
    return null;
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={(event) => onOpen(event.currentTarget)}
        aria-label={`មើលកន្រ្តកម្ហូប (${toKhmerDigits(count)} មុខ)`}
      >
        <span>មើលកន្រ្តក</span>
        <span className={styles.badge}>{toKhmerDigits(count)} មុខ</span>
      </button>
    </div>
  );
}
