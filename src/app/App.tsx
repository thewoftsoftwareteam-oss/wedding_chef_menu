import { useMemo, useRef, useState } from 'react';
import { Footer } from '../components/Footer/Footer';
import { Header } from '../components/Header/Header';
import { CATEGORIES } from '../data/categories';
import { DISHES } from '../data/dishes';
import { WEDDING_PACKAGES } from '../data/packages';
import { SITE_INFO } from '../data/site';
import { BasketDialog } from '../features/basket/BasketDialog';
import { BasketFloatingButton } from '../features/basket/BasketFloatingButton';
import { useSelectionBasket } from '../features/basket/useSelectionBasket';
import { HandoffSection } from '../features/handoff/HandoffSection';
import { buildHandoffSummary } from '../features/handoff/handoffSummary';
import { MenuSection } from '../features/menu/MenuSection';
import { PackagesSection } from '../features/packages/PackagesSection';
import type { EventInquiry } from '../types/menu';
import { useDialogReturnFocus } from '../utils/useDialogReturnFocus';
import styles from './App.module.css';

export function App() {
  const headerBasketButtonRef = useRef<HTMLButtonElement>(null);
  const [inquiry, setInquiry] = useState<EventInquiry>({});

  const {
    selectedIdSet,
    resolvedItems,
    selectedCount,
    toggleDish,
    removeDish,
    clearBasket,
  } = useSelectionBasket(DISHES, CATEGORIES);

  const {
    selectedItem: isBasketOpen,
    open: openBasket,
    close: closeBasket,
  } = useDialogReturnFocus<boolean>(headerBasketButtonRef);

  const handoffSummary = useMemo(
    () => buildHandoffSummary(resolvedItems, inquiry, SITE_INFO),
    [resolvedItems, inquiry],
  );

  return (
    <div className={styles.shell}>
      <Header
        shopInfo={SITE_INFO}
        basketCount={selectedCount}
        onOpenBasket={(trigger) => openBasket(true, trigger)}
        basketButtonRef={headerBasketButtonRef}
      />
      <main className={styles.main}>
        <PackagesSection
          categories={CATEGORIES}
          dishes={DISHES}
          packages={WEDDING_PACKAGES}
          fallbackImage={SITE_INFO.fallbackImage}
        />
        <MenuSection
          categories={CATEGORIES}
          dishes={DISHES}
          fallbackImage={SITE_INFO.fallbackImage}
          selectedDishIds={selectedIdSet}
          onToggleDish={toggleDish}
        />
      </main>
      <Footer shopInfo={SITE_INFO} extraBottomSpace={selectedCount > 0} />
      <BasketFloatingButton
        count={selectedCount}
        onOpen={(trigger) => openBasket(true, trigger)}
      />
      <BasketDialog
        isOpen={Boolean(isBasketOpen)}
        items={resolvedItems}
        shopInfo={SITE_INFO}
        onRemoveDish={removeDish}
        onClearAll={clearBasket}
        onClose={closeBasket}
        handoffSlot={
          handoffSummary ? (
            <HandoffSection
              summary={handoffSummary}
              inquiry={inquiry}
              onInquiryChange={setInquiry}
              shopInfo={SITE_INFO}
            />
          ) : undefined
        }
      />
    </div>
  );
}
