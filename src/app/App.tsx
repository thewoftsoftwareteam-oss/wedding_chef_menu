import { useMemo, useRef, useState } from 'react';
import { Footer } from '../components/Footer/Footer';
import { Header } from '../components/Header/Header';
import { ScrollToTopButton } from '../components/ScrollToTopButton/ScrollToTopButton';
import { CATEGORIES } from '../data/categories';
import { DISHES } from '../data/dishes';
import { WEDDING_PACKAGES } from '../data/packages';
import { SITE_INFO } from '../data/site';
import { BasketDialog } from '../features/basket/BasketDialog';
import { useSelectionBasket } from '../features/basket/useSelectionBasket';
import { DigitalBookDialog } from '../features/book/DigitalBookDialog';
import { HandoffSection } from '../features/handoff/HandoffSection';
import { buildHandoffSummary } from '../features/handoff/handoffSummary';
import { MenuSection } from '../features/menu/MenuSection';
import { PackagesSection } from '../features/packages/PackagesSection';
import type { EventInquiry } from '../types/menu';
import { useDialogReturnFocus } from '../utils/useDialogReturnFocus';
import styles from './App.module.css';

export function App() {
  const headerBookButtonRef = useRef<HTMLButtonElement>(null);
  const headerBasketButtonRef = useRef<HTMLButtonElement>(null);
  const [inquiry, setInquiry] = useState<EventInquiry>({});

  const {
    selectedIdSet,
    resolvedItems,
    selectedPackageIdSet,
    resolvedPackages,
    selectedCount,
    toggleDish,
    removeDish,
    togglePackage,
    removePackage,
    clearBasket,
  } = useSelectionBasket(DISHES, CATEGORIES, WEDDING_PACKAGES);

  const {
    selectedItem: isBookOpen,
    open: openBook,
    close: closeBook,
  } = useDialogReturnFocus<boolean>(headerBookButtonRef);

  const {
    selectedItem: isBasketOpen,
    open: openBasket,
    close: closeBasket,
  } = useDialogReturnFocus<boolean>(headerBasketButtonRef);

  const handoffSummary = useMemo(
    () => buildHandoffSummary(resolvedItems, inquiry, SITE_INFO, resolvedPackages),
    [resolvedItems, inquiry, resolvedPackages],
  );

  return (
    <div className={styles.shell}>
      <Header
        shopInfo={SITE_INFO}
        basketCount={selectedCount}
        dishCount={resolvedItems.length}
        packageCount={resolvedPackages.length}
        onOpenBook={(trigger) => openBook(true, trigger)}
        bookButtonRef={headerBookButtonRef}
        onOpenBasket={(trigger) => openBasket(true, trigger)}
        basketButtonRef={headerBasketButtonRef}
      />
      <main className={styles.main}>
        <PackagesSection
          categories={CATEGORIES}
          dishes={DISHES}
          packages={WEDDING_PACKAGES}
          fallbackImage={SITE_INFO.fallbackImage}
          selectedPackageIds={selectedPackageIdSet}
          onTogglePackage={togglePackage}
        />
        <MenuSection
          categories={CATEGORIES}
          dishes={DISHES}
          fallbackImage={SITE_INFO.fallbackImage}
          selectedDishIds={selectedIdSet}
          onToggleDish={toggleDish}
        />
      </main>
      <Footer shopInfo={SITE_INFO} />
      <ScrollToTopButton />
      <DigitalBookDialog
        isOpen={Boolean(isBookOpen)}
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={closeBook}
      />
      <BasketDialog
        isOpen={Boolean(isBasketOpen)}
        items={resolvedItems}
        packages={resolvedPackages}
        shopInfo={SITE_INFO}
        onRemoveDish={removeDish}
        onRemovePackage={removePackage}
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
