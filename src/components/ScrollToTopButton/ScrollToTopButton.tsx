import { useEffect, useState } from 'react';
import styles from './ScrollToTopButton.module.css';

export const DEFAULT_SCROLL_THRESHOLD = 360;
export const DEFAULT_LABEL = 'ត្រឡប់ទៅខាងលើ';

type ScrollToTopButtonProps = {
  threshold?: number;
  hasFloatingBasket?: boolean;
  label?: string;
};

export function ScrollToTopButton({
  threshold = DEFAULT_SCROLL_THRESHOLD,
  hasFloatingBasket = false,
  label = DEFAULT_LABEL,
}: ScrollToTopButtonProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => {
      setIsVisible(window.scrollY > threshold);
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateVisibility);
    };
  }, [threshold]);

  if (!isVisible) {
    return null;
  }

  function handleClick() {
    const reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,
    );
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }

  return (
    <button
      type="button"
      className={styles.button}
      data-has-floating-basket={hasFloatingBasket ? 'true' : 'false'}
      onClick={handleClick}
      aria-label={label}
      title={label}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  );
}
