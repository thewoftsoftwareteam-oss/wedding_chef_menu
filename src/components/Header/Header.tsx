import type { RefObject } from 'react';
import type { ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import styles from './Header.module.css';

type HeaderProps = {
  shopInfo: ShopInfo;
  basketCount?: number;
  onOpenBasket?: (triggerElement: HTMLButtonElement) => void;
  basketButtonRef?: RefObject<HTMLButtonElement>;
};

export function Header({
  shopInfo,
  basketCount = 0,
  onOpenBasket,
  basketButtonRef,
}: HeaderProps) {
  const countLabel = toKhmerDigits(basketCount);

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
              basketCount > 0 ? styles.basketButtonActive : ''
            }`}
            onClick={(event) => onOpenBasket(event.currentTarget)}
            aria-label={`បើកកន្រ្តកម្ហូប (${countLabel} មុខ)`}
          >
            <span>កន្រ្តកម្ហូប</span>
            <span className={styles.basketBadge}>{countLabel}</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
