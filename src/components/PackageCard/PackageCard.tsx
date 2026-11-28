import type { ResolvedWeddingPackage } from '../../features/packages/resolvePackages';
import { toKhmerDigits } from '../../utils/khmer';
import { FallbackImage } from '../FallbackImage/FallbackImage';
import styles from './PackageCard.module.css';

type PackageCardProps = {
  pkg: ResolvedWeddingPackage;
  fallbackImage: string;
  onOpenDetail: (pkg: ResolvedWeddingPackage, triggerElement: HTMLButtonElement) => void;
};

export function PackageCard({ pkg, fallbackImage, onOpenDetail }: PackageCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <FallbackImage
          className={styles.image}
          src={pkg.image}
          src960={pkg.image960}
          fallbackSrc={fallbackImage}
          sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) calc(50vw - 36px), 360px"
          alt={pkg.imageAlt}
          width={480}
          height={360}
          loading="eager"
        />
      </div>

      <div className={styles.content}>
        <div className={styles.headerRow}>
          <h3 className={styles.title}>{pkg.name}</h3>
          <span className={styles.countBadge}>{toKhmerDigits(pkg.dishes.length)} មុខ</span>
        </div>

        {pkg.description ? <p className={styles.description}>{pkg.description}</p> : null}

        {pkg.dishes.length > 0 ? (
          <ul className={styles.dishList} aria-label={`មុខម្ហូបក្នុង ${pkg.name}`}>
            {pkg.dishes.map((dish, index) => (
              <li key={dish.id} className={styles.dishItem}>
                <span className={styles.dishIndex}>{toKhmerDigits(index + 1)}.</span>
                <span className={styles.dishName}>{dish.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.emptyDishes}>មិនទាន់មានមុខម្ហូបក្នុងកញ្ចប់នេះ</p>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.detailButton}
            onClick={(event) => onOpenDetail(pkg, event.currentTarget)}
            aria-label={`មើលព័ត៌មានកញ្ចប់ ${pkg.name}`}
          >
            មើលព័ត៌មានកញ្ចប់
          </button>
        </div>
      </div>
    </article>
  );
}
