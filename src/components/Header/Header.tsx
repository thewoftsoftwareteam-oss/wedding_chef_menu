import type { RefObject } from 'react';
import { formatSelectionCountLabel } from '../../features/basket/basketLogic';
import type { ShopInfo } from '../../types/menu';
import styles from './Header.module.css';

type HeaderProps = {
  shopInfo: ShopInfo;
  basketCount?: number;
  dishCount?: number;
  packageCount?: number;
  onOpenBasket?: (triggerElement: HTMLButtonElement) => void;
  basketButtonRef?: RefObject<HTMLButtonElement>;
};

export function Header({
  shopInfo,
  basketCount = 0,
  dishCount,
  packageCount,
  onOpenBasket,
  basketButtonRef,
}: HeaderProps) {
  const resolvedDishCount = dishCount ?? basketCount;
  const resolvedPackageCount = packageCount ?? 0;
  const hasSelections = resolvedDishCount + resolvedPackageCount > 0;
  const countLabel = formatSelectionCountLabel(resolvedDishCount, resolvedPackageCount);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <div className={styles.brandGroup}>
          <p className={styles.brand}>{shopInfo.shopName}</p>
          <h1 className={styles.title}>{shopInfo.menuTitle}</h1>
          <p className={styles.tagline}>{shopInfo.tagline}</p>
        </div>

        {onOpenBasket ? (
          <button
            ref={basketButtonRef}
            type="button"
            className={`${styles.basketButton} ${
              hasSelections ? styles.basketButtonActive : ''
            }`}
            onClick={(event) => onOpenBasket(event.currentTarget)}
            aria-label={`បើកកន្ត្រកម្ហូប (${countLabel})`}
          >
            <span>កន្ត្រកម្ហូប</span>
            <span className={styles.basketBadge}>{countLabel}</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
