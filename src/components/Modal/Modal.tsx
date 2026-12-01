import { useEffect, useRef, type ReactNode } from 'react';
import styles from './Modal.module.css';

type ModalSize = 'md' | 'lg' | 'book';

type ModalProps = {
  isOpen: boolean;
  labelledBy: string;
  onClose: () => void;
  headerBadge?: ReactNode;
  size?: ModalSize;
  children: ReactNode;
};

const DIALOG_SIZE_CLASS: Record<ModalSize, string> = {
  md: styles.dialogMd,
  lg: styles.dialogLg,
  book: styles.dialogBook,
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isVerticallyScrollableElement(element: Element, dialogEl: HTMLElement): boolean {
  if (element.scrollHeight <= element.clientHeight + 1) {
    return false;
  }
  if (element === dialogEl) {
    return true;
  }
  const { overflowY } = window.getComputedStyle(element);
  if (overflowY === 'auto' || overflowY === 'scroll') {
    return true;
  }
  // jsdom leaves textarea computed overflowY empty instead of UA default 'auto'
  return element instanceof HTMLTextAreaElement && overflowY === '';
}

function findScrollableAncestor(
  target: Node,
  dialogEl: HTMLElement,
  predicate: (element: Element) => boolean,
): boolean {
  let node: Node | null = target;

  while (node) {
    if (
      node instanceof Element &&
      isVerticallyScrollableElement(node, dialogEl) &&
      predicate(node)
    ) {
      return true;
    }
    if (node === dialogEl) {
      break;
    }
    node = node.parentNode;
  }

  return false;
}

export function Modal({
  isOpen,
  labelledBy,
  onClose,
  headerBadge,
  size = 'md',
  children,
}: ModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const backdropEl = backdropRef.current;

    const previousHtmlOverflow = htmlEl.style.overflow;
    const previousHtmlOverscrollBehavior = htmlEl.style.overscrollBehavior;
    const previousBodyOverflow = bodyEl.style.overflow;
    const previousBodyOverscrollBehavior = bodyEl.style.overscrollBehavior;
    const previousBodyPaddingRight = bodyEl.style.paddingRight;

    const clientWidth = htmlEl.clientWidth;
    const scrollbarGap = clientWidth > 0 ? Math.max(0, window.innerWidth - clientWidth) : 0;

    htmlEl.style.overflow = 'hidden';
    htmlEl.style.overscrollBehavior = 'none';
    // Use `clip` on body so it does not become a scroll container that un-sticks Header/toolbar.
    bodyEl.style.overflow = 'clip';
    bodyEl.style.overscrollBehavior = 'none';

    if (scrollbarGap > 0) {
      const basePaddingRight =
        Number.parseFloat(window.getComputedStyle(bodyEl).paddingRight) || 0;
      bodyEl.style.paddingRight = `${basePaddingRight + scrollbarGap}px`;
    }

    closeButtonRef.current?.focus({ preventScroll: true });

    let lastTouchX: number | null = null;
    let lastTouchY: number | null = null;

    function handleTouchStart(event: TouchEvent) {
      if (event.touches.length !== 1) {
        lastTouchX = null;
        lastTouchY = null;
        return;
      }
      const touch = event.touches[0];
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
    }

    function resetTouchOrigin(event: TouchEvent) {
      if (event.touches.length === 1) {
        const touch = event.touches[0];
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        return;
      }
      lastTouchX = null;
      lastTouchY = null;
    }

    function handleTouchMove(event: TouchEvent) {
      if (event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      const dialogEl = dialogRef.current;
      const target = event.target;

      if (!dialogEl || !(target instanceof Node) || !dialogEl.contains(target)) {
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        event.preventDefault();
        return;
      }

      if (lastTouchX === null || lastTouchY === null) {
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
        if (!findScrollableAncestor(target, dialogEl, () => true)) {
          event.preventDefault();
        }
        return;
      }

      const deltaX = touch.clientX - lastTouchX;
      const deltaY = touch.clientY - lastTouchY;
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;

      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        return;
      }

      if (deltaY === 0) {
        if (!findScrollableAncestor(target, dialogEl, () => true)) {
          event.preventDefault();
        }
        return;
      }

      const canScroll = findScrollableAncestor(target, dialogEl, (el) =>
        deltaY > 0
          ? el.scrollTop > 0
          : el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      );
      if (!canScroll) {
        event.preventDefault();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const activeElement = document.activeElement as HTMLElement | null;
        if (!activeElement || !focusables.includes(activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    if (backdropEl) {
      backdropEl.addEventListener('touchstart', handleTouchStart, { passive: true });
      backdropEl.addEventListener('touchmove', handleTouchMove, { passive: false });
      backdropEl.addEventListener('touchend', resetTouchOrigin, { passive: true });
      backdropEl.addEventListener('touchcancel', resetTouchOrigin, { passive: true });
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (backdropEl) {
        backdropEl.removeEventListener('touchstart', handleTouchStart);
        backdropEl.removeEventListener('touchmove', handleTouchMove);
        backdropEl.removeEventListener('touchend', resetTouchOrigin);
        backdropEl.removeEventListener('touchcancel', resetTouchOrigin);
      }
      htmlEl.style.overflow = previousHtmlOverflow;
      htmlEl.style.overscrollBehavior = previousHtmlOverscrollBehavior;
      bodyEl.style.overflow = previousBodyOverflow;
      bodyEl.style.overscrollBehavior = previousBodyOverscrollBehavior;
      bodyEl.style.paddingRight = previousBodyPaddingRight;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      ref={backdropRef}
      className={styles.backdrop}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className={`${styles.dialog} ${DIALOG_SIZE_CLASS[size]}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        <div className={styles.topBar}>
          {headerBadge ?? <span />}
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="បិទផ្ទាំងព័ត៌មាន"
          >
            ✕ បិទ
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
