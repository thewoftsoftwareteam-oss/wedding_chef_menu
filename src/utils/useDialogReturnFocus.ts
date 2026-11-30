import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

function focusWithoutScroll(element: HTMLElement | null | undefined) {
  if (!element) {
    return;
  }
  // Prevent sticky header triggers from scrolling the background page behind scroll-padding-top.
  element.focus({ preventScroll: true });
}

export function useDialogReturnFocus<T>(fallbackFocusRef?: RefObject<HTMLElement>) {
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (selectedItem) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      if (triggerRef.current && triggerRef.current.isConnected) {
        focusWithoutScroll(triggerRef.current);
      } else {
        focusWithoutScroll(fallbackFocusRef?.current);
      }
    }
  }, [selectedItem, fallbackFocusRef]);

  const open = useCallback((item: T, triggerElement: HTMLButtonElement) => {
    triggerRef.current = triggerElement;
    setSelectedItem(item);
  }, []);

  const close = useCallback(() => {
    setSelectedItem(null);
  }, []);

  return { selectedItem, open, close };
}
