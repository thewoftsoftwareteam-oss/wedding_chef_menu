import { useEffect, useRef, useState } from 'react';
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
  const headerRef = useRef<HTMLElement>(null);
  const [isStickyEnabled, setIsStickyEnabled] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);

  const resolvedDishCount = dishCount ?? basketCount;
  const resolvedPackageCount = packageCount ?? 0;
  const hasSelections = resolvedDishCount + resolvedPackageCount > 0;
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
