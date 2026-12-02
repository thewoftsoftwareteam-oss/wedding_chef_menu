import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { CategoryIcon } from '../../components/CategorySectionHeader/CategoryIcon';
import { FallbackImage } from '../../components/FallbackImage/FallbackImage';
import { Modal } from '../../components/Modal/Modal';
import type { Category, Dish, ShopInfo, WeddingPackage } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import type { PdfQuality } from '../../utils/pdfCanvas';
import { buildTelegramChatUrl, formatTelegramDisplayLabel } from '../../utils/telegram';
import {
  canSharePdfFile,
  downloadPdfBlob,
  isAbortError,
  sharePdfBlob,
} from '../../utils/pdfActions';
import { buildDigitalBookModel, getBookChapters } from './bookModel';
import { BOOK_PDF_FILENAME, generateDigitalBookPdfBlob } from './bookPdf';
import styles from './DigitalBookDialog.module.css';

const PDF_QUALITY_OPTIONS: readonly {
  value: PdfQuality;
  label: string;
  title: string;
}[] = [
  {
    value: 'standard',
    label: 'ស្តង់ដារ (150 DPI)',
    title: 'ទំហំស្រាល រហ័សសម្រាប់ទូរស័ព្ទ និង Telegram',
  },
  {
    value: 'print',
    label: 'បោះពុម្ពច្បាស់ (300 DPI)',
    title: 'គុណភាពខ្ពស់ 300 DPI និងរូបភាព 960px សម្រាប់បោះពុម្ព',
  },
];

type PdfStatusState = {
  kind: 'progress' | 'success' | 'info' | 'error';
  message: string;
  percent?: number;
};

type DigitalBookDialogProps = {
  isOpen: boolean;
  shopInfo: ShopInfo;
  categories: readonly Category[];
  dishes: readonly Dish[];
  packages: readonly WeddingPackage[];
  onClose: () => void;
  actionsSlot?: ReactNode;
};

function toTelHref(phone: string): string {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

function isTextEntryElement(node: EventTarget | null): boolean {
  if (!(node instanceof HTMLElement)) {
    return false;
  }
  if (node.isContentEditable) {
    return true;
  }
  const tag = node.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function isInsideQualityRadioGroup(node: EventTarget | null): boolean {
  return node instanceof Element && Boolean(node.closest('[role="radiogroup"]'));
}

export function DigitalBookDialog({
  isOpen,
  shopInfo,
  categories,
  dishes,
  packages,
  onClose,
  actionsSlot,
}: DigitalBookDialogProps) {
  const headingId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const pageStageRef = useRef<HTMLDivElement>(null);
  const chapterListRef = useRef<HTMLDivElement>(null);
  const footerBarRef = useRef<HTMLDivElement>(null);
  const qualityButtonRefs = useRef<Record<PdfQuality, HTMLButtonElement | null>>({
    standard: null,
    print: null,
  });
  const isMountedRef = useRef(true);
  const isBusyRef = useRef(false);
  const exportTokenRef = useRef(0);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isFooterSticky, setIsFooterSticky] = useState(true);
  const [pdfQuality, setPdfQuality] = useState<PdfQuality>('standard');
  const [activePdfAction, setActivePdfAction] = useState<'download' | 'share' | null>(null);
  const [pdfStatus, setPdfStatus] = useState<PdfStatusState | null>(null);

  const supportsPdfShare = useMemo(
    () => (isOpen ? canSharePdfFile(BOOK_PDF_FILENAME) : false),
    [isOpen],
  );

  const model = useMemo(
    () =>
      buildDigitalBookModel({
        shopInfo,
        categories,
        dishes,
        packages,
      }),
    [shopInfo, categories, dishes, packages],
  );

  const chapters = useMemo(() => getBookChapters(model), [model]);
  const maxPageIndex = Math.max(0, model.pages.length - 1);
  const safePageIndex = Math.min(currentPageIndex, maxPageIndex);
  const currentPage = model.pages[safePageIndex];

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      exportTokenRef.current += 1;
      isBusyRef.current = false;
      setActivePdfAction(null);
      setPdfStatus(null);
      setCurrentPageIndex(0);
      setPdfQuality('standard');
    }
  }, [isOpen]);

  useEffect(() => {
    if (currentPageIndex > maxPageIndex) {
      setCurrentPageIndex(maxPageIndex);
    }
  }, [currentPageIndex, maxPageIndex]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const dialogEl = contentRef.current?.closest('[role="dialog"]');
    if (dialogEl instanceof HTMLElement) {
      dialogEl.scrollTop = 0;
    }
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
    if (pageStageRef.current) {
      pageStageRef.current.scrollTop = 0;
    }

    const listEl = chapterListRef.current;
    const activeChip = listEl?.querySelector<HTMLButtonElement>('[aria-current="page"]');
    if (listEl && activeChip && listEl.scrollWidth > listEl.clientWidth) {
      const listRect = listEl.getBoundingClientRect();
      const chipRect = activeChip.getBoundingClientRect();
      const chipLeft = listEl.scrollLeft + (chipRect.left - listRect.left);
      const chipRight = chipLeft + chipRect.width;
      const maxScrollLeft = Math.max(0, listEl.scrollWidth - listEl.clientWidth);

      if (chipRect.width >= listEl.clientWidth || chipLeft - 8 < listEl.scrollLeft) {
        listEl.scrollLeft = Math.min(maxScrollLeft, Math.max(0, chipLeft - 8));
      } else if (chipRight + 8 > listEl.scrollLeft + listEl.clientWidth) {
        listEl.scrollLeft = Math.min(
          maxScrollLeft,
          Math.max(0, chipRight - listEl.clientWidth + 8),
        );
      }
    }
  }, [isOpen, safePageIndex]);

  useEffect(() => {
    if (!isOpen) {
      setIsFooterSticky(true);
      return;
    }

    const footerEl = footerBarRef.current;
    const dialogEl = contentRef.current?.closest('[role="dialog"]');
    if (!footerEl || !(dialogEl instanceof HTMLElement)) {
      return;
    }

    const updateFooterSticky = () => {
      const viewportHeight = window.innerHeight;
      const dialogHeight = dialogEl.getBoundingClientRect().height || viewportHeight;
      const footerHeight = footerEl.getBoundingClientRect().height;
      setIsFooterSticky(viewportHeight > 480 && footerHeight <= dialogHeight * 0.25);
    };

    updateFooterSticky();

    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(updateFooterSticky) : null;
    resizeObserver?.observe(footerEl);
    resizeObserver?.observe(dialogEl);
    window.addEventListener('resize', updateFooterSticky);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateFooterSticky);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }
      if (
        isTextEntryElement(event.target) ||
        isTextEntryElement(document.activeElement) ||
        isInsideQualityRadioGroup(event.target) ||
        isInsideQualityRadioGroup(document.activeElement)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setCurrentPageIndex((prev) => Math.min(maxPageIndex, prev + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setCurrentPageIndex((prev) => Math.max(0, prev - 1));
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, maxPageIndex]);

  function goToPageNumber(pageNumber: number) {
    const targetIndex = Math.min(Math.max(0, pageNumber - 1), maxPageIndex);
    setCurrentPageIndex(targetIndex);
  }

  function handleQualityKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (isBusyRef.current) {
      return;
    }
    const nextQuality: PdfQuality = pdfQuality === 'standard' ? 'print' : 'standard';
    setPdfQuality(nextQuality);
    qualityButtonRefs.current[nextQuality]?.focus();
  }

  async function handleBookPdfAction(mode: 'download' | 'share') {
    if (isBusyRef.current) {
      return;
    }

    const selectedQuality = pdfQuality;
    const runToken = exportTokenRef.current + 1;
    exportTokenRef.current = runToken;
    isBusyRef.current = true;
    setActivePdfAction(mode);
    setPdfStatus({
      kind: 'progress',
      percent: 2,
      message: 'កំពុងរៀបចំសៀវភៅមុខម្ហូប...',
    });

    const isCurrentRun = () => isMountedRef.current && exportTokenRef.current === runToken;

    try {
      const blob = await generateDigitalBookPdfBlob(model, {
        baseUrl: import.meta.env.BASE_URL,
        quality: selectedQuality,
        onProgress: (progress) => {
          if (!isCurrentRun()) {
            return;
          }
          setPdfStatus({
            kind: 'progress',
            percent: progress.percent,
            message: `${progress.message} (${toKhmerDigits(progress.percent)}%)`,
          });
        },
      });

      if (!isCurrentRun()) {
        return;
      }

      if (mode === 'download') {
        downloadPdfBlob(blob, BOOK_PDF_FILENAME);
        setPdfStatus({
          kind: 'success',
          message: `បានទាញយក «${BOOK_PDF_FILENAME}» រួចរាល់។`,
        });
        return;
      }

      const outcome = await sharePdfBlob(
        blob,
        BOOK_PDF_FILENAME,
        'សៀវភៅមុខម្ហូប',
        `សៀវភៅមុខម្ហូប — ${shopInfo.shopName}`,
      );
      if (!isCurrentRun()) {
        return;
      }

      if (outcome === 'shared') {
        setPdfStatus({
          kind: 'success',
          message: `បានរៀបចំចែករំលែក «${BOOK_PDF_FILENAME}» រួចរាល់។`,
        });
      } else {
        setPdfStatus({
          kind: 'info',
          message: 'បានបោះបង់ការចែករំលែក។ លោកអ្នកនៅតែអាចទាញយកសៀវភៅ PDF បានជានិច្ច។',
        });
      }
    } catch (error) {
      if (!isCurrentRun()) {
        return;
      }

      if (mode === 'share' && isAbortError(error)) {
        setPdfStatus({
          kind: 'info',
          message: 'បានបោះបង់ការចែករំលែក។ លោកអ្នកនៅតែអាចទាញយកសៀវភៅ PDF បានជានិច្ច។',
        });
        return;
      }

      setPdfStatus({
        kind: 'error',
        message:
          mode === 'share'
            ? 'មិនអាចចែករំលែកសៀវភៅ PDF ដោយផ្ទាល់បានទេ សូមចុច «ទាញយកសៀវភៅ (PDF)» ជំនួសវិញ។'
            : 'មិនអាចបង្កើតសៀវភៅ PDF បានទេ សូមសាកល្បងម្ដងទៀត។',
      });
    } finally {
      if (isCurrentRun()) {
        isBusyRef.current = false;
        setActivePdfAction(null);
      }
    }
  }

  const isPdfBusy = activePdfAction !== null;
  const telegramDisplayLabel = formatTelegramDisplayLabel(shopInfo.telegramUsername);
  const telegramChatUrl = buildTelegramChatUrl(shopInfo.telegramUsername);

  return (
    <Modal
      isOpen={isOpen}
      size="book"
      labelledBy={headingId}
      onClose={onClose}
      headerBadge={
        <span className={styles.pageBadge}>
          ទំព័រ {toKhmerDigits(currentPage.pageNumber)} / {toKhmerDigits(model.totalPages)}
        </span>
      }
    >
      <div
        ref={contentRef}
        className={styles.bookShell}
        data-footer-sticky={isFooterSticky ? 'true' : 'false'}
      >
        <nav className={styles.chapterNav} aria-label="ជំពូកសៀវភៅមុខម្ហូប">
          <div ref={chapterListRef} className={styles.chapterList}>
            {chapters.map((chapter) => {
              const isActive =
                currentPage.pageNumber >= chapter.startPageNumber &&
                currentPage.pageNumber <= chapter.endPageNumber;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  className={styles.chapterChip}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => goToPageNumber(chapter.pageNumber)}
                >
                  {chapter.label}
                </button>
              );
            })}
          </div>
        </nav>

        <div ref={pageStageRef} className={styles.pageStage}>
          {currentPage.kind === 'cover' ? (
            <section className={`${styles.pageCard} ${styles.coverPage}`}>
              <p className={styles.coverEyebrow}>{currentPage.shopInfo.shopName}</p>
              <h2 id={headingId} className={styles.coverTitle}>
                សៀវភៅមុខម្ហូប
              </h2>
              <p className={styles.coverSubtitle}>{currentPage.shopInfo.menuTitle}</p>
              <p className={styles.coverTagline}>{currentPage.shopInfo.tagline}</p>
              <p className={styles.coverOwner}>
                អ្នកទទួលបន្ទុក៖ {currentPage.shopInfo.ownerName}
              </p>

              <ul className={styles.coverStats} aria-label="សង្ខេបមាតិកាសៀវភៅមុខម្ហូប">
                {currentPage.packageCount > 0 ? (
                  <li className={styles.coverStatChip}>
                    {toKhmerDigits(currentPage.packageCount)} ឈុតម្ហូបរោងការ
                  </li>
                ) : null}
                <li className={styles.coverStatChip}>
                  {toKhmerDigits(currentPage.dishCount)} មុខម្ហូប
                </li>
                <li className={styles.coverStatChip}>
                  {toKhmerDigits(currentPage.categoryCount)} ប្រភេទម្ហូប
                </li>
              </ul>

              <button
                type="button"
                className={styles.coverStartButton}
                onClick={() => goToPageNumber(2)}
              >
                បើកមាតិកា
              </button>

              <p className={styles.catalogNote}>
                សៀវភៅមុខម្ហូបសម្រាប់ភ្ញៀវពិគ្រោះ និងជ្រើសរើសជាមួយចុងភៅ • គ្មានការបង្ហាញតម្លៃ
              </p>
            </section>
          ) : null}

          {currentPage.kind === 'toc' ? (
            <section className={styles.pageCard}>
              <div className={styles.pageHeader}>
                <h2 id={headingId} className={styles.pageTitle}>
                  មាតិកា
                </h2>
                <p className={styles.pageMeta}>
                  សរុប {toKhmerDigits(currentPage.totalPages)} ទំព័រ • ចុចលើជំពូកដើម្បីរំលងទៅទំព័រនោះ
                </p>
              </div>

              <ol className={styles.tocList}>
                {currentPage.entries.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      className={styles.tocButton}
                      onClick={() => goToPageNumber(entry.pageNumber)}
                    >
                      <span className={styles.tocLead}>
                        {entry.kind === 'category' && entry.categoryId ? (
                          <span className={styles.tocIconWrap} aria-hidden="true">
                            <CategoryIcon
                              categoryId={entry.categoryId}
                              className={styles.tocIcon}
                            />
                          </span>
                        ) : null}
                        <span className={styles.tocTitle}>{entry.title}</span>
                      </span>

                      <span className={styles.tocTrail}>
                        {entry.itemCount !== undefined ? (
                          <span className={styles.tocCount}>
                            {toKhmerDigits(entry.itemCount)}{' '}
                            {entry.kind === 'packages' ? 'ឈុត' : 'មុខ'}
                          </span>
                        ) : null}
                        <span className={styles.tocPagePill}>
                          ទំព័រ {toKhmerDigits(entry.pageNumber)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {currentPage.kind === 'packages' ? (
            <section className={styles.pageCard}>
              <div className={styles.pageHeader}>
                <h2 id={headingId} className={styles.pageTitle}>
                  កញ្ចប់ម្ហូបរោងការ
                </h2>
                <p className={styles.pageMeta}>
                  {toKhmerDigits(currentPage.totalPackageCount)} ឈុត • (ទំព័រ{' '}
                  {toKhmerDigits(currentPage.subPageIndex)} /{' '}
                  {toKhmerDigits(currentPage.subPageTotal)})
                </p>
              </div>

              <div
                className={styles.packagesGrid}
                data-count={currentPage.packages.length}
              >
                {currentPage.packages.map((pkg) => (
                  <article key={pkg.id} className={styles.packageCard}>
                    <div className={styles.packageMedia}>
                      <FallbackImage
                        className={styles.packageImage}
                        src={pkg.image}
                        src960={pkg.image960}
                        fallbackSrc={shopInfo.fallbackImage}
                        sizes="(max-width: 639px) 90vw, 420px"
                        alt={pkg.imageAlt}
                        width={480}
                        height={360}
                        loading="eager"
                      />
                    </div>
                    <div className={styles.packageBody}>
                      <div className={styles.packageTitleRow}>
                        <h3 className={styles.packageTitle}>{pkg.name}</h3>
                        <span className={styles.packageCountPill}>
                          {toKhmerDigits(pkg.dishNames.length)} មុខ
                        </span>
                      </div>
                      {pkg.description ? (
                        <p className={styles.packageDescription}>{pkg.description}</p>
                      ) : null}
                      {pkg.dishNames.length > 0 ? (
                        <ol
                          className={styles.packageDishList}
                          aria-label={`មុខម្ហូបក្នុង ${pkg.name}`}
                        >
                          {pkg.dishNames.map((dishName, index) => (
                            <li key={`${pkg.id}-${index}`} className={styles.packageDishItem}>
                              {toKhmerDigits(index + 1)}. {dishName}
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {currentPage.kind === 'category' ? (
            <section className={styles.pageCard}>
              <div className={styles.categoryHeader}>
                <span className={styles.categoryIconBadge} aria-hidden="true">
                  <CategoryIcon
                    categoryId={currentPage.category.id}
                    className={styles.categoryIcon}
                  />
                </span>
                <div className={styles.categoryHeadingGroup}>
                  <h2 id={headingId} className={styles.pageTitle}>
                    {currentPage.category.name}
                  </h2>
                  <p className={styles.pageMeta}>
                    {toKhmerDigits(currentPage.categoryDishTotal)} មុខ • (ទំព័រ{' '}
                    {toKhmerDigits(currentPage.subPageIndex)} /{' '}
                    {toKhmerDigits(currentPage.subPageTotal)})
                  </p>
                </div>
              </div>

              <div className={styles.dishGrid}>
                {currentPage.dishes.map((dish, index) => (
                  <article key={dish.id} className={styles.dishCard}>
                    <div className={styles.dishThumbWrap}>
                      <FallbackImage
                        className={styles.dishThumb}
                        src={dish.image}
                        fallbackSrc={shopInfo.fallbackImage}
                        sizes="(max-width: 639px) 34vw, 180px"
                        alt={dish.imageAlt}
                        width={480}
                        height={360}
                        loading="eager"
                      />
                    </div>
                    <div className={styles.dishBody}>
                      <h3 className={styles.dishName}>
                        <span className={styles.dishOrder}>
                          {toKhmerDigits(currentPage.startDishIndex + index + 1)}.
                        </span>{' '}
                        {dish.name}
                      </h3>
                      {dish.description ? (
                        <p className={styles.dishDescription}>{dish.description}</p>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          {currentPage.kind === 'back-cover' ? (
            <section className={`${styles.pageCard} ${styles.backCoverPage}`}>
              <div className={styles.pageHeader}>
                <p className={styles.backCoverBrand}>{currentPage.shopInfo.shopName}</p>
                <h2 id={headingId} className={styles.pageTitle}>
                  ព័ត៌មានទំនាក់ទំនង និងសេវាកម្ម
                </h2>
                <p className={styles.pageMeta}>
                  អ្នកទទួលបន្ទុក៖ {currentPage.shopInfo.ownerName}
                </p>
              </div>

              <div className={styles.backCoverGrid}>
                <div className={styles.backCoverSection}>
                  <h3 className={styles.subHeading}>លេខទូរស័ព្ទ និង Telegram</h3>
                  <ul className={styles.phoneList}>
                    {currentPage.shopInfo.phones.map((phone) => (
                      <li key={phone}>
                        <a className={styles.phoneLink} href={toTelHref(phone)}>
                          {phone}
                        </a>
                      </li>
                    ))}
                  </ul>
                  {telegramDisplayLabel ? (
                    <div className={styles.telegramWrap}>
                      <a
                        className={styles.telegramLink}
                        href={telegramChatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Telegram: {telegramDisplayLabel}
                      </a>
                    </div>
                  ) : null}

                  <h3 className={styles.subHeading}>អាសយដ្ឋាន</h3>
                  <ul className={styles.addressList}>
                    {currentPage.shopInfo.addresses.map((address, index) => (
                      <li key={address} className={styles.addressItem}>
                        <span className={styles.addressLabel}>
                          អាសយដ្ឋានទី{toKhmerDigits(index + 1)}៖
                        </span>{' '}
                        {address}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={styles.backCoverSection}>
                  <h3 className={styles.subHeading}>សេវាកម្ម និងការកុម្ម៉ង់</h3>
                  <ul className={styles.serviceList}>
                    {currentPage.shopInfo.serviceNotes.map((note) => (
                      <li key={note} className={styles.serviceItem}>
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className={styles.catalogNote}>
                សៀវភៅមុខម្ហូបនេះសម្រាប់ពិគ្រោះជម្រើសម្ហូបជាមួយចុងភៅប៉ុណ្ណោះ មិនមែនជាវិក្កយបត្រ
                ឬឯកសារទូទាត់ទេ។
              </p>
            </section>
          ) : null}
        </div>

        <div
          ref={footerBarRef}
          className={styles.footerBar}
          data-sticky={isFooterSticky ? 'true' : 'false'}
        >
          {actionsSlot !== undefined ? (
            <div className={styles.actionsSlot}>{actionsSlot}</div>
          ) : (
            <div className={styles.pdfSection}>
              <div className={styles.pdfControls}>
                <div
                  className={styles.qualityGroup}
                  role="radiogroup"
                  aria-label="គុណភាពឯកសារ PDF"
                  onKeyDown={handleQualityKeyDown}
                >
                  {PDF_QUALITY_OPTIONS.map((option) => {
                    const isSelected = pdfQuality === option.value;
                    return (
                      <button
                        key={option.value}
                        ref={(node) => {
                          qualityButtonRefs.current[option.value] = node;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        disabled={isPdfBusy}
                        title={option.title}
                        className={`${styles.qualityButton} ${
                          isSelected ? styles.qualityButtonActive : ''
                        }`}
                        onClick={() => setPdfQuality(option.value)}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className={styles.pdfActions}>
                <button
                  type="button"
                  className={styles.pdfDownloadButton}
                  disabled={isPdfBusy}
                  aria-busy={activePdfAction === 'download'}
                  onClick={() => void handleBookPdfAction('download')}
                >
                  <svg
                    className={styles.actionIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path d="M12 3v12" />
                    <path d="m7 10 5 5 5-5" />
                    <path d="M5 20h14" />
                  </svg>
                  {activePdfAction === 'download'
                    ? 'កំពុងបង្កើតសៀវភៅ PDF...'
                    : 'ទាញយកសៀវភៅ (PDF)'}
                </button>

                {supportsPdfShare ? (
                  <button
                    type="button"
                    className={styles.pdfShareButton}
                    disabled={isPdfBusy}
                    aria-busy={activePdfAction === 'share'}
                    onClick={() => void handleBookPdfAction('share')}
                  >
                    <svg
                      className={styles.actionIcon}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <circle cx="18" cy="5" r="3" />
                      <circle cx="6" cy="12" r="3" />
                      <circle cx="18" cy="19" r="3" />
                      <path d="m8.6 13.5 6.8 4" />
                      <path d="m15.4 6.5-6.8 4" />
                    </svg>
                    {activePdfAction === 'share' ? 'កំពុងរៀបចំ PDF...' : 'ចែករំលែក PDF'}
                  </button>
                ) : null}
              </div>

              {pdfStatus ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`${styles.pdfStatus} ${
                    pdfStatus.kind === 'error'
                      ? styles.pdfStatusError
                      : pdfStatus.kind === 'success'
                        ? styles.pdfStatusSuccess
                        : pdfStatus.kind === 'info'
                          ? styles.pdfStatusInfo
                          : styles.pdfStatusProgress
                  }`}
                >
                  <p className={styles.pdfStatusText}>{pdfStatus.message}</p>
                  {pdfStatus.kind === 'progress' && pdfStatus.percent !== undefined ? (
                    <div className={styles.progressTrack} aria-hidden="true">
                      <div
                        className={styles.progressFill}
                        style={{
                          width: `${Math.max(4, Math.min(100, pdfStatus.percent))}%`,
                        }}
                      />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}

          <div className={styles.navControls}>
            <button
              type="button"
              className={styles.navButton}
              disabled={safePageIndex <= 0}
              onClick={() => setCurrentPageIndex((prev) => Math.max(0, prev - 1))}
            >
              <svg
                className={styles.navIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
              ទំព័រមុន
            </button>

            <span className={styles.navProgress} aria-live="polite">
              ទំព័រ {toKhmerDigits(currentPage.pageNumber)} / {toKhmerDigits(model.totalPages)}
            </span>

            <button
              type="button"
              className={styles.navButton}
              disabled={safePageIndex >= maxPageIndex}
              onClick={() => setCurrentPageIndex((prev) => Math.min(maxPageIndex, prev + 1))}
            >
              ទំព័របន្ទាប់
              <svg
                className={styles.navIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
