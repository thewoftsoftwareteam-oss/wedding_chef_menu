import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { formatSelectionCountLabel } from '../../features/basket/basketLogic';
import type { ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import styles from './Header.module.css';

type HeaderProps = {
  shopInfo: ShopInfo;
  basketCount?: number;
  dishCount?: number;
  packageCount?: number;
  onOpenBook?: (triggerElement: HTMLButtonElement) => void;
  bookButtonRef?: RefObject<HTMLButtonElement>;
  onOpenBasket?: (triggerElement: HTMLButtonElement) => void;
  basketButtonRef?: RefObject<HTMLButtonElement>;
};

export function Header({
  shopInfo,
  basketCount = 0,
  dishCount,
  packageCount,
  onOpenBook,
  bookButtonRef,
  onOpenBasket,
  basketButtonRef,
}: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const [isStickyEnabled, setIsStickyEnabled] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  const resolvedDishCount = Math.max(0, dishCount ?? basketCount);
  const resolvedPackageCount = Math.max(0, packageCount ?? 0);
  const totalCount = resolvedDishCount + resolvedPackageCount;
  const hasSelections = totalCount > 0;
  const countLabel = formatSelectionCountLabel(resolvedDishCount, resolvedPackageCount);

  useEffect(() => {
    const headerEl = headerRef.current;
    const rootStyle = document.documentElement.style;
    if (!headerEl) {
      return;
    }

    const updateStickyState = () => {
      const viewportHeight = window.innerHeight;
      const headerHeight = headerEl.getBoundingClientRect().height;
      const fitsComfortably =
        viewportHeight > 480 && headerHeight <= viewportHeight * 0.25;
      setIsStickyEnabled(fitsComfortably);
      if (fitsComfortably && headerHeight > 0) {
        rootStyle.setProperty('--appbar-sticky-offset', `${Math.ceil(headerHeight)}px`);
      } else {
        rootStyle.setProperty('--appbar-sticky-offset', '0px');
      }
    };

    updateStickyState();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(updateStickyState) : null;
    resizeObserver?.observe(headerEl);
    window.addEventListener('resize', updateStickyState);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateStickyState);
      rootStyle.removeProperty('--appbar-sticky-offset');
    };
  }, []);

  useEffect(() => {
    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 4);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateScrollState);
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className={styles.header}
      data-sticky={isStickyEnabled ? 'true' : 'false'}
      data-scrolled={isScrolled ? 'true' : 'false'}
    >
      <div className={styles.inner}>
        <div className={styles.brandGroup}>
          <p className={styles.brand}>{shopInfo.shopName}</p>
          <h1 className={styles.title}>{shopInfo.menuTitle}</h1>
          <p className={styles.tagline}>{shopInfo.tagline}</p>
        </div>

        {onOpenBook || onOpenBasket ? (
          <div className={styles.actions}>
            {onOpenBook ? (
              <button
                ref={bookButtonRef}
                type="button"
                className={styles.bookButton}
                onClick={(event) => onOpenBook(event.currentTarget)}
                aria-label="បើកសៀវភៅមុខម្ហូប"
                title="បើកសៀវភៅមុខម្ហូប"
              >
                <svg
                  className={styles.bookIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                </svg>
              </button>
            ) : null}

            {onOpenBasket ? (
              <button
                ref={basketButtonRef}
                type="button"
                className={`${styles.basketButton} ${
                  hasSelections ? styles.basketButtonActive : ''
                }`}
                onClick={(event) => onOpenBasket(event.currentTarget)}
                aria-label={`បើកកន្ត្រកម្ហូប (${countLabel})`}
                title={`បើកកន្ត្រកម្ហូប (${countLabel})`}
              >
                <svg
                  className={styles.cartIcon}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle cx="8" cy="21" r="1" />
                  <circle cx="19" cy="21" r="1" />
                  <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                </svg>
                {hasSelections ? (
                  <span className={styles.basketBadge} aria-hidden="true">
                    {toKhmerDigits(totalCount)}
                  </span>
                ) : null}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
