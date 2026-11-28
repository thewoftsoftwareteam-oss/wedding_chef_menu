import { useId } from 'react';
import type { ResolvedWeddingPackage } from '../../features/packages/resolvePackages';
import { toKhmerDigits } from '../../utils/khmer';
import { FallbackImage } from '../FallbackImage/FallbackImage';
import { Modal } from '../Modal/Modal';
import styles from './PackageDialog.module.css';

type PackageDialogProps = {
  pkg: ResolvedWeddingPackage | null;
  categoryNameById: ReadonlyMap<string, string>;
  fallbackImage: string;
  isSelected?: boolean;
  onToggleSelect?: (packageId: string) => void;
  onClose: () => void;
};

export function PackageDialog({
  pkg,
  categoryNameById,
  fallbackImage,
  isSelected = false,
  onToggleSelect,
  onClose,
}: PackageDialogProps) {
  const titleId = useId();

  return (
    <Modal
      isOpen={Boolean(pkg)}
      labelledBy={titleId}
      onClose={onClose}
      size="lg"
      headerBadge={
        pkg ? (
          <span className={styles.countBadge}>{toKhmerDigits(pkg.dishes.length)} មុខម្ហូប</span>
        ) : undefined
      }
    >
      {pkg ? (
        <>
          <div className={styles.media}>
            <FallbackImage
              className={styles.image}
              src={pkg.image}
              src960={pkg.image960}
              preferHighRes
              fallbackSrc={fallbackImage}
              sizes="(max-width: 639px) 92vw, 640px"
              alt={pkg.imageAlt}
              width={960}
              height={720}
              loading="eager"
            />
          </div>

          <div className={styles.content}>
            <h2 id={titleId} className={styles.title}>
              {pkg.name}
            </h2>
            {pkg.description ? <p className={styles.description}>{pkg.description}</p> : null}

            {onToggleSelect ? (
              <div className={styles.actions}>
                <button
                  type="button"
                  className={`${styles.selectButton} ${
                    isSelected ? styles.selectButtonActive : ''
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => onToggleSelect(pkg.id)}
                >
                  {isSelected ? '✓ បានរើសឈុតក្នុងកន្រ្តក' : 'រើសឈុតនេះដាក់កន្រ្តក'}
                </button>
              </div>
            ) : null}

            <h3 className={styles.listHeading}>បញ្ជីមុខម្ហូបក្នុងកញ្ចប់</h3>

            {pkg.dishes.length > 0 ? (
              <ul className={styles.dishList}>
                {pkg.dishes.map((dish, index) => {
                  const categoryName = categoryNameById.get(dish.categoryId);
                  return (
                    <li key={dish.id} className={styles.dishItem}>
                      <div className={styles.thumbWrap}>
                        <FallbackImage
                          className={styles.thumb}
                          src={dish.image}
                          fallbackSrc={fallbackImage}
                          sizes="72px"
                          alt={dish.imageAlt}
                          width={72}
                          height={54}
                          loading="lazy"
                        />
                      </div>
                      <div className={styles.dishInfo}>
                        <span className={styles.dishName}>
                          {toKhmerDigits(index + 1)}. {dish.name}
                        </span>
                        {categoryName ? (
                          <span className={styles.dishCategory}>{categoryName}</span>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={styles.emptyDishes}>មិនទាន់មានមុខម្ហូបក្នុងកញ្ចប់នេះ</p>
            )}
          </div>
        </>
      ) : null}
    </Modal>
  );
}
