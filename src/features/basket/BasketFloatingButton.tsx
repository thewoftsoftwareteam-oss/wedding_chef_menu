import { useEffect, useRef } from 'react';
import { formatSelectionCountLabel } from './basketLogic';
import styles from './BasketFloatingButton.module.css';

const FLOATING_BASKET_OFFSET_VAR = '--floating-basket-offset';
const FLOATING_BASKET_GAP_PX = 12;

type BasketFloatingButtonProps = {
  count?: number;
  dishCount?: number;
  packageCount?: number;
  onOpen: (triggerElement: HTMLButtonElement) => void;
};

export function BasketFloatingButton({
  count,
  dishCount,
  packageCount,
  onOpen,
}: BasketFloatingButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const resolvedDishCount = dishCount ?? count ?? 0;
  const resolvedPackageCount = packageCount ?? 0;
  const totalCount = resolvedDishCount + resolvedPackageCount;
  const countLabel =
    totalCount > 0 ? formatSelectionCountLabel(resolvedDishCount, resolvedPackageCount) : '';

  useEffect(() => {
    const rootStyle = document.documentElement.style;
    const buttonEl = buttonRef.current;

    if (totalCount <= 0 || !buttonEl) {
      rootStyle.removeProperty(FLOATING_BASKET_OFFSET_VAR);
      return;
    }

    const updateOffset = () => {
      const height = buttonEl.getBoundingClientRect().height;
      if (height > 0) {
        rootStyle.setProperty(
          FLOATING_BASKET_OFFSET_VAR,
          `${Math.ceil(height) + FLOATING_BASKET_GAP_PX}px`,
        );
      } else {
        rootStyle.removeProperty(FLOATING_BASKET_OFFSET_VAR);
      }
    };

    updateOffset();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(updateOffset) : null;
    resizeObserver?.observe(buttonEl);
    window.addEventListener('resize', updateOffset);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateOffset);
      rootStyle.removeProperty(FLOATING_BASKET_OFFSET_VAR);
    };
  }, [totalCount, countLabel]);

  if (totalCount <= 0) {
    return null;
  }

  return (
    <div className={styles.wrapper}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        onClick={(event) => onOpen(event.currentTarget)}
        aria-label={`មើលកន្ត្រកម្ហូប (${countLabel})`}
      >
        <span>មើលកន្ត្រក</span>
        <span className={styles.badge}>{countLabel}</span>
      </button>
    </div>
  );
}
