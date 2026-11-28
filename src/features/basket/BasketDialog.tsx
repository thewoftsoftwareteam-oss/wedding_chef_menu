import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { FallbackImage } from '../../components/FallbackImage/FallbackImage';
import { Modal } from '../../components/Modal/Modal';
import type { ShopInfo } from '../../types/menu';
import { copyTextToClipboard } from '../../utils/clipboard';
import { toKhmerDigits } from '../../utils/khmer';
import { formatBasketAsText, type BasketDishItem } from './basketLogic';
import styles from './BasketDialog.module.css';

type BasketDialogProps = {
  isOpen: boolean;
  items: readonly BasketDishItem[];
  shopInfo: ShopInfo;
  onRemoveDish: (dishId: string) => void;
  onClearAll: () => void;
  onClose: () => void;
  handoffSlot?: ReactNode;
};

type CopyFeedback = {
  status: 'success' | 'error';
  message: string;
};

export function BasketDialog({
  isOpen,
  items,
  shopInfo,
  onRemoveDish,
  onClearAll,
  onClose,
  handoffSlot,
}: BasketDialogProps) {
  const titleId = useId();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null);
  const returnToMenuRef = useRef<HTMLButtonElement>(null);
  const cancelClearRef = useRef<HTMLButtonElement>(null);
  const itemListRef = useRef<HTMLUListElement>(null);
  const prevCountRef = useRef(items.length);
  const pendingRemoveFocusRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      setIsConfirmingClear(false);
      setCopyFeedback(null);
      pendingRemoveFocusRef.current = false;
      prevCountRef.current = items.length;
      return;
    }

    if (prevCountRef.current > 0 && items.length === 0) {
      pendingRemoveFocusRef.current = false;
      setIsConfirmingClear(false);
      returnToMenuRef.current?.focus();
    } else if (pendingRemoveFocusRef.current) {
      pendingRemoveFocusRef.current = false;
      itemListRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    }
    prevCountRef.current = items.length;
  }, [isOpen, items.length]);

  useEffect(() => {
    if (isConfirmingClear) {
      cancelClearRef.current?.focus();
    }
  }, [isConfirmingClear]);

  useEffect(() => {
    setCopyFeedback(null);
  }, [items]);

  async function handleCopyList() {
    const text = formatBasketAsText(items, shopInfo);
    if (!text) {
      return;
    }
    const ok = await copyTextToClipboard(text);
    setCopyFeedback(
      ok
        ? { status: 'success', message: 'បានចម្លងបញ្ជីម្ហូបរួចរាល់' }
        : {
            status: 'error',
            message: 'មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ សូមសាកល្បងម្ដងទៀត',
          },
    );
  }

  function handleRemoveItem(dishId: string) {
    pendingRemoveFocusRef.current = true;
    onRemoveDish(dishId);
  }

  function handleConfirmClear() {
    setIsConfirmingClear(false);
    onClearAll();
  }

  return (
    <Modal
      isOpen={isOpen}
      labelledBy={titleId}
      onClose={onClose}
      size="lg"
      headerBadge={<span className={styles.countBadge}>{toKhmerDigits(items.length)} មុខ</span>}
    >
      <div className={styles.content}>
        <h2 id={titleId} className={styles.title}>
          កន្រ្តកម្ហូបដែលបានរើស
        </h2>

        {items.length === 0 ? (
          <div className={styles.emptyState}>
            <p className={styles.emptyText}>មិនទាន់មានម្ហូបក្នុងកន្រ្តកនៅឡើយទេ</p>
            <button
              ref={returnToMenuRef}
              type="button"
              className={styles.primaryButton}
              onClick={onClose}
            >
              ត្រឡប់ទៅមីនុយ
            </button>
          </div>
        ) : (
          <>
            <p className={styles.helperText}>
              បញ្ជីនេះរក្សាទុកក្នុងកម្មវិធីរុករកលើឧបករណ៍នេះ សម្រាប់យកទៅពិគ្រោះជាមួយចុងភៅ។
            </p>

            <ul ref={itemListRef} className={styles.itemList}>
              {items.map((item, index) => (
                <li key={item.dish.id} className={styles.itemRow}>
                  <div className={styles.thumbWrap}>
                    <FallbackImage
                      className={styles.thumb}
                      src={item.dish.image}
                      fallbackSrc={shopInfo.fallbackImage}
                      sizes="72px"
                      alt={item.dish.imageAlt}
                      width={72}
                      height={54}
                      loading="lazy"
                    />
                  </div>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemName}>
                      {toKhmerDigits(index + 1)}. {item.dish.name}
                    </span>
                    {item.categoryName ? (
                      <span className={styles.itemCategory}>{item.categoryName}</span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => handleRemoveItem(item.dish.id)}
                    aria-label={`ដក ${item.dish.name} ចេញ`}
                  >
                    ដកចេញ
                  </button>
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => void handleCopyList()}
              >
                ចម្លងបញ្ជីម្ហូប
              </button>

              {!isConfirmingClear ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setIsConfirmingClear(true)}
                >
                  លុបបញ្ជីទាំងមូល
                </button>
              ) : null}
            </div>

            {isConfirmingClear ? (
              <div
                className={styles.confirmBox}
                role="group"
                aria-label="បញ្ជាក់ការលុបបញ្ជីម្ហូបទាំងមូល"
              >
                <p className={styles.confirmText}>
                  តើអ្នកប្រាកដជាចង់លុបម្ហូបទាំងអស់ចេញពីកន្រ្តកមែនទេ?
                </p>
                <div className={styles.confirmActions}>
                  <button
                    type="button"
                    className={styles.dangerButton}
                    onClick={handleConfirmClear}
                  >
                    បញ្ជាក់ការលុប
                  </button>
                  <button
                    ref={cancelClearRef}
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => setIsConfirmingClear(false)}
                  >
                    បោះបង់
                  </button>
                </div>
              </div>
            ) : null}

            {copyFeedback ? (
              <p
                role="status"
                aria-live="polite"
                className={`${styles.feedback} ${
                  copyFeedback.status === 'error' ? styles.feedbackError : styles.feedbackSuccess
                }`}
              >
                {copyFeedback.message}
              </p>
            ) : null}

            {handoffSlot ? <div className={styles.handoffSlot}>{handoffSlot}</div> : null}
          </>
        )}
      </div>
    </Modal>
  );
}
