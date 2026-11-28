import type { Dish } from '../../types/menu';
import { FallbackImage } from '../FallbackImage/FallbackImage';
import styles from './DishCard.module.css';

type DishCardProps = {
  dish: Dish;
  fallbackImage: string;
  eager?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (dishId: string) => void;
  onOpenDetail: (dish: Dish, triggerElement: HTMLButtonElement) => void;
};

export function DishCard({
  dish,
  fallbackImage,
  eager = false,
  isSelected = false,
  onToggleSelect,
  onOpenDetail,
}: DishCardProps) {
  return (
    <article className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}>
      <button
        type="button"
        className={styles.detailButton}
        onClick={(event) => onOpenDetail(dish, event.currentTarget)}
        aria-label={`មើលរូប និងព័ត៌មាន ${dish.name}`}
      >
        <div className={styles.media}>
          <FallbackImage
            className={styles.image}
            src={dish.image}
            src960={dish.image960}
            fallbackSrc={fallbackImage}
            sizes="(max-width: 639px) calc(50vw - 24px), (max-width: 1023px) 33vw, 280px"
            alt={dish.imageAlt}
            width={480}
            height={360}
            loading={eager ? 'eager' : 'lazy'}
          />
        </div>
        <div className={styles.body}>
          <span className={styles.title}>{dish.name}</span>
        </div>
      </button>

      {onToggleSelect ? (
        <div className={styles.cardFooter}>
          <button
            type="button"
            className={`${styles.selectButton} ${isSelected ? styles.selectButtonActive : ''}`}
            aria-pressed={isSelected}
            aria-label={
              isSelected
                ? `ដក ${dish.name} ចេញពីកន្រ្តក`
                : `រើស ${dish.name} ដាក់ក្នុងកន្រ្តក`
            }
            onClick={() => onToggleSelect(dish.id)}
          >
            {isSelected ? '✓ បានរើស' : 'រើសម្ហូប'}
          </button>
        </div>
      ) : null}
    </article>
  );
}
