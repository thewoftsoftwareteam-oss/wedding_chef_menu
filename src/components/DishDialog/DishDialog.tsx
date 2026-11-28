import { useId } from 'react';
import type { Dish } from '../../types/menu';
import { FallbackImage } from '../FallbackImage/FallbackImage';
import { Modal } from '../Modal/Modal';
import styles from './DishDialog.module.css';

type DishDialogProps = {
  dish: Dish | null;
  categoryName?: string;
  fallbackImage: string;
  isSelected?: boolean;
  onToggleSelect?: (dishId: string) => void;
  onClose: () => void;
};

export function DishDialog({
  dish,
  categoryName,
  fallbackImage,
  isSelected = false,
  onToggleSelect,
  onClose,
}: DishDialogProps) {
  const titleId = useId();

  return (
    <Modal
      isOpen={Boolean(dish)}
      labelledBy={titleId}
      onClose={onClose}
      size="md"
      headerBadge={categoryName ? <span className={styles.categoryBadge}>{categoryName}</span> : undefined}
    >
      {dish ? (
        <>
          <div className={styles.media}>
            <FallbackImage
              className={styles.image}
              src={dish.image}
              src960={dish.image960}
              preferHighRes
              fallbackSrc={fallbackImage}
              sizes="(max-width: 639px) 92vw, 544px"
              alt={dish.imageAlt}
              width={960}
              height={720}
              loading="eager"
            />
          </div>

          <div className={styles.content}>
            <h2 id={titleId} className={styles.title}>
              {dish.name}
            </h2>
            {dish.description ? <p className={styles.description}>{dish.description}</p> : null}

            {onToggleSelect ? (
              <div className={styles.actions}>
                <button
                  type="button"
                  className={`${styles.selectButton} ${
                    isSelected ? styles.selectButtonActive : ''
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => onToggleSelect(dish.id)}
                >
                  {isSelected ? '✓ បានរើសក្នុងកន្រ្តក' : 'រើសម្ហូបដាក់កន្រ្តក'}
                </button>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </Modal>
  );
}
