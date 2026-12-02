import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
import { SITE_INFO } from '../../data/site';
import { toKhmerDigits } from '../../utils/khmer';
import * as pdfActions from '../../utils/pdfActions';
import { buildDigitalBookModel } from './bookModel';
import * as bookPdf from './bookPdf';
import { DigitalBookDialog } from './DigitalBookDialog';

describe('DigitalBookDialog', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
  });

  afterEach(() => {
    document.documentElement.style.overflow = '';
    document.documentElement.style.overscrollBehavior = '';
    document.body.style.overflow = '';
    document.body.style.overscrollBehavior = '';
    vi.restoreAllMocks();
  });

  it('renders nothing and zero images when closed', () => {
    const { container } = render(
      <DigitalBookDialog
        isOpen={false}
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });

  it('navigates Cover -> TOC -> Packages -> Category -> Back Cover via Prev/Next, TOC, chapter strip, and keyboard arrows while resetting scrollTop', async () => {
    const user = userEvent.setup();
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });
    const totalKhmer = toKhmerDigits(model.totalPages);

    render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
        actionsSlot={<button type="button">ទាញយកសៀវភៅ (PDF)</button>}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' })).toBeInTheDocument();
    expect(within(dialog).getByText(SITE_INFO.menuTitle)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'ទាញយកសៀវភៅ (PDF)' })).toBeInTheDocument();

    const prevBtn = within(dialog).getByRole('button', { name: 'ទំព័រមុន' });
    const nextBtn = within(dialog).getByRole('button', { name: 'ទំព័របន្ទាប់' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).not.toBeDisabled();

    const chapterNav = within(dialog).getByRole('navigation', { name: 'ជំពូកសៀវភៅមុខម្ហូប' });
    const bookShell = chapterNav.parentElement as HTMLElement;
    const pageStage = chapterNav.nextElementSibling as HTMLElement;
    expect(bookShell).toHaveAttribute('data-footer-sticky', 'true');
    expect(within(chapterNav).getByRole('button', { name: 'ក្របមុខ' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Flip to TOC via Next button
    dialog.scrollTop = 180;
    bookShell.scrollTop = 140;
    pageStage.scrollTop = 260;
    await user.click(nextBtn);
    expect(dialog.scrollTop).toBe(0);
    expect(bookShell.scrollTop).toBe(0);
    expect(pageStage.scrollTop).toBe(0);
    expect(within(dialog).getByRole('heading', { level: 2, name: 'មាតិកា' })).toBeInTheDocument();
    expect(within(chapterNav).getByRole('button', { name: 'មាតិកា' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(prevBtn).not.toBeDisabled();

    // Jump straight to a category via TOC entry
    const soupsTocEntry = model.tocEntries.find((entry) => entry.categoryId === 'soups')!;
    const soupsTocBtn = within(dialog).getByRole('button', {
      name: new RegExp(`សម្ល និងស៊ុប.*ទំព័រ ${toKhmerDigits(soupsTocEntry.pageNumber)}`),
    });
    dialog.scrollTop = 220;
    bookShell.scrollTop = 160;
    pageStage.scrollTop = 310;
    await user.click(soupsTocBtn);
    expect(dialog.scrollTop).toBe(0);
    expect(bookShell.scrollTop).toBe(0);
    expect(pageStage.scrollTop).toBe(0);
    expect(within(dialog).getByRole('heading', { level: 2, name: 'សម្ល និងស៊ុប' })).toBeInTheDocument();
    expect(within(chapterNav).getByRole('button', { name: 'សម្ល និងស៊ុប' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Next subpage inside same category keeps category chip active
    await user.click(nextBtn);
    expect(within(dialog).getByText(new RegExp(`ទំព័រ ២ / ${toKhmerDigits(soupsTocEntry.pageCount)}`))).toBeInTheDocument();
    expect(within(chapterNav).getByRole('button', { name: 'សម្ល និងស៊ុប' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Jump to Packages via chapter strip and verify package cards + FallbackImage
    bookShell.scrollTop = 90;
    pageStage.scrollTop = 190;
    await user.click(within(chapterNav).getByRole('button', { name: 'កញ្ចប់ម្ហូបរោងការ' }));
    expect(bookShell.scrollTop).toBe(0);
    expect(pageStage.scrollTop).toBe(0);
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'កញ្ចប់ម្ហូបរោងការ' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('កញ្ចប់មង្គលការប្រពៃណី')).toBeInTheDocument();

    // Keyboard ArrowRight / ArrowLeft moves pages; modifier combos do not
    expect(within(dialog).getByText(/ទំព័រ ១ \/ ២/)).toBeInTheDocument();
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(within(dialog).getByText(/ទំព័រ ១ \/ ២/)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'កញ្ចប់ម្ហូបរោងការ' }),
    ).toBeInTheDocument();

    // Advance within Packages chapter, then into first category, then back via ArrowLeft
    pageStage.scrollTop = 150;
    await user.keyboard('{ArrowRight}');
    expect(pageStage.scrollTop).toBe(0);
    expect(within(dialog).getByText(/ទំព័រ ២ \/ ២/)).toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'អាហារសាមគ្គី' })).toBeInTheDocument();
    await user.keyboard('{ArrowLeft}');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'កញ្ចប់ម្ហូបរោងការ' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/ទំព័រ ២ \/ ២/)).toBeInTheDocument();

    // Jump to Back Cover and verify contact links + disabled Next button
    await user.click(within(chapterNav).getByRole('button', { name: 'ទំនាក់ទំនង' }));
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'ព័ត៌មានទំនាក់ទំនង និងសេវាកម្ម' }),
    ).toBeInTheDocument();
    expect(nextBtn).toBeDisabled();
    expect(within(dialog).getAllByText(`ទំព័រ ${totalKhmer} / ${totalKhmer}`)).toHaveLength(2);

    const phoneLink = within(dialog).getByRole('link', { name: '092 98 23 00' });
    expect(phoneLink).toHaveAttribute('href', 'tel:092982300');
    const telegramLink = within(dialog).getByRole('link', { name: 'Telegram: 096 49 78 343' });
    expect(telegramLink).toHaveAttribute('href', 'https://t.me/+855964978343');
    expect(dialog.textContent).not.toContain('@+');

    // Zero price or checkout wording across rendered text
    expect(dialog.textContent).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រទូទាត់/);
  });

  it('ignores ArrowLeft/ArrowRight when focus is inside a text input inside actionsSlot', async () => {
    const user = userEvent.setup();
    render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
        actionsSlot={<input aria-label="ស្វែងរកក្នុងសៀវភៅ" />}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const input = within(dialog).getByLabelText('ស្វែងរកក្នុងសៀវភៅ');
    await user.click(input);
    await user.keyboard('{ArrowRight}');

    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' }),
    ).toBeInTheDocument();
  });

  it('excludes 175-8 across all pages, falls back broken dish images, and resets to Cover when reopened', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const chapterNav = within(dialog).getByRole('navigation', { name: 'ជំពូកសៀវភៅមុខម្ហូប' });
    await user.click(within(chapterNav).getByRole('button', { name: 'ម្ហូបបន្ថែម និងនំ' }));

    expect(within(dialog).getByText('ខគោនំប៉័ង')).toBeInTheDocument();
    expect(within(dialog).queryByText('175-8')).not.toBeInTheDocument();

    const dishThumb = within(dialog).getByAltText('ខគោនំប៉័ង');
    fireEvent.error(dishThumb);
    expect(dishThumb).toHaveAttribute('src', '/images/fallback.webp');

    rerender(
      <DigitalBookDialog
        isOpen={false}
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={onClose}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={onClose}
      />,
    );
    expect(
      within(screen.getByRole('dialog')).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' }),
    ).toBeInTheDocument();
  });

  it('integrates with App Header trigger, locks html/body scroll while open, and returns focus to Book trigger on close', async () => {
    const user = userEvent.setup();
    render(<App />);

    const bookButton = screen.getByRole('button', { name: 'បើកសៀវភៅមុខម្ហូប' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(bookButton);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' })).toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('clip');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(bookButton).toHaveFocus();
  });

  it('aligns chapter strip scrollLeft via getBoundingClientRect deltas across horizontal dialog offsets and wide chips', async () => {
    const user = userEvent.setup();
    render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const chapterNav = within(dialog).getByRole('navigation', { name: 'ជំពូកសៀវភៅមុខម្ហូប' });
    const listEl = chapterNav.firstElementChild as HTMLElement;
    const chips = Array.from(listEl.querySelectorAll<HTMLButtonElement>('button'));

    // Simulate desktop centered modal offset (listRect.left = 265) and narrow viewport for wide chip testing
    const listLeft = 265;
    let clientWidth = 260;
    let currentScrollLeft = 0;

    // Assign realistic horizontal positions inside listEl (wide chip > clientWidth)
    const chipMetrics = new Map<HTMLElement, { leftOffset: number; width: number }>();
    let cursor = 2;
    for (const chip of chips) {
      const label = chip.textContent?.trim() ?? '';
      const width = label === 'ម្ហូបពិសេស និងដុត/ចំហុយ' ? 290 : 96;
      chipMetrics.set(chip, { leftOffset: cursor, width });
      cursor += width + 8;
    }
    const scrollWidth = cursor + 2;

    Object.defineProperty(listEl, 'clientWidth', {
      configurable: true,
      get: () => clientWidth,
    });
    Object.defineProperty(listEl, 'scrollWidth', {
      configurable: true,
      get: () => scrollWidth,
    });
    Object.defineProperty(listEl, 'scrollLeft', {
      configurable: true,
      get: () => currentScrollLeft,
      set: (value: number) => {
        currentScrollLeft = value;
      },
    });
    vi.spyOn(listEl, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: listLeft,
          right: listLeft + clientWidth,
          width: clientWidth,
          top: 60,
          bottom: 104,
          height: 44,
          x: listLeft,
          y: 60,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    for (const chip of chips) {
      const metrics = chipMetrics.get(chip)!;
      // Inject deceptive offsetLeft including backdrop/modal horizontal offset to prove offsetLeft is not used
      Object.defineProperty(chip, 'offsetLeft', {
        configurable: true,
        get: () => listLeft + metrics.leftOffset,
      });
      Object.defineProperty(chip, 'offsetWidth', {
        configurable: true,
        get: () => metrics.width,
      });
      vi.spyOn(chip, 'getBoundingClientRect').mockImplementation(() => {
        const left = listLeft + metrics.leftOffset - currentScrollLeft;
        return {
          left,
          right: left + metrics.width,
          width: metrics.width,
          top: 60,
          bottom: 104,
          height: 44,
          x: left,
          y: 60,
          toJSON: () => ({}),
        } as DOMRect;
      });
    }

    // 1. Jump to Back Cover ('ទំនាក់ទំនង') at end of strip -> scrolls toward the end cleanly
    const backCoverChip = within(chapterNav).getByRole('button', { name: 'ទំនាក់ទំនង' });
    await user.click(backCoverChip);
    const backMetrics = chipMetrics.get(backCoverChip)!;
    expect(currentScrollLeft).toBe(
      Math.min(scrollWidth - clientWidth, backMetrics.leftOffset + backMetrics.width - clientWidth + 8),
    );
    expect(backCoverChip.getBoundingClientRect().right).toBeLessThanOrEqual(
      listEl.getBoundingClientRect().right,
    );

    // 2. Return to Cover ('ក្របមុខ') -> resets scrollLeft cleanly to 0 despite listRect.left = 265 offset
    const coverChip = within(chapterNav).getByRole('button', { name: 'ក្របមុខ' });
    await user.click(coverChip);
    expect(currentScrollLeft).toBe(0);
    expect(coverChip.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      listEl.getBoundingClientRect().left,
    );

    // 3. Jump to wide chip ('ម្ហូបពិសេស និងដុត/ចំហុយ', 290px > 260px clientWidth) -> aligns start edge cleanly without left-clipping
    const wideChip = within(chapterNav).getByRole('button', { name: 'ម្ហូបពិសេស និងដុត/ចំហុយ' });
    await user.click(wideChip);
    const wideMetrics = chipMetrics.get(wideChip)!;
    expect(currentScrollLeft).toBe(Math.max(0, wideMetrics.leftOffset - 8));
    expect(wideChip.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      listEl.getBoundingClientRect().left,
    );

    // 4. Test wide chip starting near offset 0 (clamps to 0 without negative scrollLeft)
    clientWidth = 260;
    chipMetrics.set(coverChip, { leftOffset: 2, width: 290 });
    vi.spyOn(coverChip, 'getBoundingClientRect').mockImplementation(() => {
      const left = listLeft + 2 - currentScrollLeft;
      return {
        left,
        right: left + 290,
        width: 290,
        top: 60,
        bottom: 104,
        height: 44,
        x: left,
        y: 60,
        toJSON: () => ({}),
      } as DOMRect;
    });
    await user.click(coverChip);
    expect(currentScrollLeft).toBe(0);
    expect(coverChip.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      listEl.getBoundingClientRect().left,
    );
  });

  it('downloads catalog PDF with live Khmer progress, prevents concurrent double-clicks, and hides Share when unsupported', async () => {
    const user = userEvent.setup();
    let resolvePdf!: (blob: Blob) => void;
    const pendingPdf = new Promise<Blob>((resolve) => {
      resolvePdf = resolve;
    });
    let capturedOnProgress: ((progress: bookPdf.BookPdfProgress) => void) | undefined;

    const generateSpy = vi
      .spyOn(bookPdf, 'generateDigitalBookPdfBlob')
      .mockImplementation((_model, opts) => {
        capturedOnProgress = opts?.onProgress;
        return pendingPdf;
      });
    const downloadSpy = vi.spyOn(pdfActions, 'downloadPdfBlob').mockImplementation(() => {});

    render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const downloadBtn = within(dialog).getByRole('button', { name: 'ទាញយកសៀវភៅ (PDF)' });
    expect(within(dialog).queryByRole('button', { name: 'ចែករំលែក PDF' })).not.toBeInTheDocument();

    await user.click(downloadBtn);
    // Immediate double click while in-flight must not trigger a second export
    fireEvent.click(downloadBtn);

    expect(generateSpy).toHaveBeenCalledTimes(1);
    expect(downloadBtn).toBeDisabled();
    expect(downloadBtn).toHaveAttribute('aria-busy', 'true');
    expect(downloadBtn).toHaveTextContent('កំពុងបង្កើតសៀវភៅ PDF...');
    expect(within(dialog).getByRole('status')).toHaveTextContent('កំពុងរៀបចំសៀវភៅមុខម្ហូប');

    capturedOnProgress?.({
      phase: 'rendering',
      completed: 5,
      total: 23,
      percent: 48,
      currentPage: 5,
      totalPages: 23,
      message: 'កំពុងរៀបចំទំព័រទី ៥ / ២៣...',
    });

    await waitFor(() => {
      expect(within(dialog).getByRole('status')).toHaveTextContent(
        'កំពុងរៀបចំទំព័រទី ៥ / ២៣... (៤៨%)',
      );
    });

    const outBlob = new Blob(['%PDF-1.4 catalog'], { type: 'application/pdf' });
    resolvePdf(outBlob);

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(outBlob, bookPdf.BOOK_PDF_FILENAME);
      expect(within(dialog).getByRole('status')).toHaveTextContent(
        `បានទាញយក «${bookPdf.BOOK_PDF_FILENAME}» រួចរាល់។`,
      );
    });
    expect(downloadBtn).not.toBeDisabled();
  });

  it('shows Share PDF when supported, handles AbortError cancellation cleanly, and reports export errors', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi
        .fn()
        .mockRejectedValueOnce(Object.assign(new Error('Cancelled'), { name: 'AbortError' }))
        .mockResolvedValueOnce(undefined),
      configurable: true,
    });

    const outBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const generateSpy = vi
      .spyOn(bookPdf, 'generateDigitalBookPdfBlob')
      .mockResolvedValueOnce(outBlob)
      .mockResolvedValueOnce(outBlob)
      .mockRejectedValueOnce(new Error('Canvas failure'));

    render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const shareBtn = within(dialog).getByRole('button', { name: 'ចែករំលែក PDF' });
    const downloadBtn = within(dialog).getByRole('button', { name: 'ទាញយកសៀវភៅ (PDF)' });

    // 1. User cancels native share sheet (AbortError) -> informative message without error text
    await user.click(shareBtn);
    await waitFor(() => {
      const status = within(dialog).getByRole('status');
      expect(status).toHaveTextContent('បានបោះបង់ការចែករំលែក');
      expect(status).not.toHaveTextContent('មិនអាច');
    });

    // 2. User confirms share -> success message
    await user.click(shareBtn);
    await waitFor(() => {
      expect(within(dialog).getByRole('status')).toHaveTextContent(
        `បានរៀបចំចែករំលែក «${bookPdf.BOOK_PDF_FILENAME}» រួចរាល់។`,
      );
    });

    // 3. Export failure -> error message and unlocked buttons
    await user.click(downloadBtn);
    await waitFor(() => {
      expect(within(dialog).getByRole('status')).toHaveTextContent(
        'មិនអាចបង្កើតសៀវភៅ PDF បានទេ សូមសាកល្បងម្ដងទៀត។',
      );
    });
    expect(downloadBtn).not.toBeDisabled();
    expect(shareBtn).not.toBeDisabled();
    expect(generateSpy).toHaveBeenCalledTimes(3);
  });

  it('guards against stale or unmounted updates if dialog closes mid-export', async () => {
    const user = userEvent.setup();
    let resolvePdf!: (blob: Blob) => void;
    const pendingPdf = new Promise<Blob>((resolve) => {
      resolvePdf = resolve;
    });
    let emitProgress: ((progress: bookPdf.BookPdfProgress) => void) | undefined;

    vi.spyOn(bookPdf, 'generateDigitalBookPdfBlob').mockImplementation((_model, opts) => {
      emitProgress = opts?.onProgress;
      return pendingPdf;
    });
    const downloadSpy = vi.spyOn(pdfActions, 'downloadPdfBlob').mockImplementation(() => {});

    const { rerender } = render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const downloadBtn = within(screen.getByRole('dialog')).getByRole('button', {
      name: 'ទាញយកសៀវភៅ (PDF)',
    });
    await user.click(downloadBtn);

    // Close and reopen while export #1 is still pending
    rerender(
      <DigitalBookDialog
        isOpen={false}
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );
    rerender(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    // Late progress/resolve from export #1 must not download or pollute reopened dialog
    emitProgress?.({
      phase: 'rendering',
      completed: 10,
      total: 23,
      percent: 70,
      totalPages: 23,
      message: 'late',
    });
    resolvePdf(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    await Promise.resolve();
    await Promise.resolve();

    expect(downloadSpy).not.toHaveBeenCalled();
    const reopenedDialog = screen.getByRole('dialog');
    expect(within(reopenedDialog).queryByRole('status')).not.toBeInTheDocument();
    expect(
      within(reopenedDialog).getByRole('button', { name: 'ទាញយកសៀវភៅ (PDF)' }),
    ).not.toBeDisabled();
  });

  it('toggles data-footer-sticky between true and false for short landscape viewports and tall zoomed footers', () => {
    const innerHeightDescriptor = Object.getOwnPropertyDescriptor(window, 'innerHeight');
    let mockInnerHeight = 900;
    let mockDialogHeight = 800;
    let mockFooterHeight = 115;

    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => mockInnerHeight,
    });

    try {
      render(
        <DigitalBookDialog
          isOpen
          shopInfo={SITE_INFO}
          categories={CATEGORIES}
          dishes={DISHES}
          packages={WEDDING_PACKAGES}
          onClose={() => {}}
        />,
      );

      const dialog = screen.getByRole('dialog');
      const bookShell = dialog.querySelector<HTMLElement>('[data-footer-sticky]')!;
      const footerBar = dialog.querySelector<HTMLElement>('[data-sticky]')!;

      vi.spyOn(dialog, 'getBoundingClientRect').mockImplementation(
        () => ({ height: mockDialogHeight }) as DOMRect,
      );
      vi.spyOn(footerBar, 'getBoundingClientRect').mockImplementation(
        () => ({ height: mockFooterHeight }) as DOMRect,
      );

      fireEvent(window, new Event('resize'));
      expect(bookShell).toHaveAttribute('data-footer-sticky', 'true');
      expect(footerBar).toHaveAttribute('data-sticky', 'true');

      // Short landscape viewport (<= 480px) switches to non-sticky inner scroll
      mockInnerHeight = 320;
      mockDialogHeight = 296;
      fireEvent(window, new Event('resize'));
      expect(bookShell).toHaveAttribute('data-footer-sticky', 'false');
      expect(footerBar).toHaveAttribute('data-sticky', 'false');

      // Tall viewport with 200% zoomed footer (> 25% of fixed dialog height) keeps false
      mockInnerHeight = 812;
      mockDialogHeight = 764;
      mockFooterHeight = 240;
      fireEvent(window, new Event('resize'));
      expect(bookShell).toHaveAttribute('data-footer-sticky', 'false');
      expect(footerBar).toHaveAttribute('data-sticky', 'false');

      // Restoring normal viewport and footer ratio restores sticky footer
      mockInnerHeight = 900;
      mockDialogHeight = 800;
      mockFooterHeight = 115;
      fireEvent(window, new Event('resize'));
      expect(bookShell).toHaveAttribute('data-footer-sticky', 'true');
      expect(footerBar).toHaveAttribute('data-sticky', 'true');
    } finally {
      if (innerHeightDescriptor) {
        Object.defineProperty(window, 'innerHeight', innerHeightDescriptor);
      }
    }
  });

  it('supports @username Telegram targets and hides Telegram link when target is blank on Back Cover', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <DigitalBookDialog
        isOpen
        shopInfo={{ ...SITE_INFO, telegramUsername: 'vannceo' }}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const chapterNav = within(dialog).getByRole('navigation', { name: 'ជំពូកសៀវភៅមុខម្ហូប' });
    await user.click(within(chapterNav).getByRole('button', { name: 'ទំនាក់ទំនង' }));

    const usernameLink = within(dialog).getByRole('link', { name: 'Telegram: @vannceo' });
    expect(usernameLink).toHaveAttribute('href', 'https://t.me/vannceo');

    rerender(
      <DigitalBookDialog
        isOpen
        shopInfo={{ ...SITE_INFO, telegramUsername: '' }}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    expect(within(screen.getByRole('dialog')).queryByRole('link', { name: /^Telegram:/ })).not.toBeInTheDocument();
  });

  it('renders 2-level PDF quality radiogroup with roving focus, prevents book page turns on ArrowLeft/ArrowRight, disables while busy, and passes selected quality to download and share', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockResolvedValue(undefined),
      configurable: true,
    });

    let resolvePending!: (blob: Blob) => void;
    const pendingBlob = new Promise<Blob>((resolve) => {
      resolvePending = resolve;
    });
    const outBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });

    const generateSpy = vi
      .spyOn(bookPdf, 'generateDigitalBookPdfBlob')
      .mockImplementationOnce(() => pendingBlob)
      .mockResolvedValueOnce(outBlob)
      .mockResolvedValueOnce(outBlob);
    vi.spyOn(pdfActions, 'downloadPdfBlob').mockImplementation(() => {});

    const { rerender } = render(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const dialog = screen.getByRole('dialog');
    const radioGroup = within(dialog).getByRole('radiogroup', { name: 'គុណភាពឯកសារ PDF' });
    const standardRadio = within(radioGroup).getByRole('radio', { name: 'ស្តង់ដារ (150 DPI)' });
    const printRadio = within(radioGroup).getByRole('radio', { name: 'បោះពុម្ពច្បាស់ (300 DPI)' });

    expect(standardRadio).toHaveAttribute('aria-checked', 'true');
    expect(standardRadio).toHaveAttribute('tabindex', '0');
    expect(standardRadio).toHaveAttribute(
      'title',
      'ទំហំស្រាល រហ័សសម្រាប់ទូរស័ព្ទ និង Telegram',
    );
    expect(printRadio).toHaveAttribute('aria-checked', 'false');
    expect(printRadio).toHaveAttribute('tabindex', '-1');
    expect(printRadio).toHaveAttribute(
      'title',
      'គុណភាពខ្ពស់ 300 DPI និងរូបភាព 960px សម្រាប់បោះពុម្ព',
    );

    // ArrowRight inside radiogroup selects print, moves focus, and MUST NOT flip book page from Cover
    standardRadio.focus();
    await user.keyboard('{ArrowRight}');
    expect(printRadio).toHaveFocus();
    expect(printRadio).toHaveAttribute('aria-checked', 'true');
    expect(printRadio).toHaveAttribute('tabindex', '0');
    expect(standardRadio).toHaveAttribute('aria-checked', 'false');
    expect(standardRadio).toHaveAttribute('tabindex', '-1');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' }),
    ).toBeInTheDocument();

    // ArrowLeft inside radiogroup selects standard, moves focus, and MUST NOT flip book page
    await user.keyboard('{ArrowLeft}');
    expect(standardRadio).toHaveFocus();
    expect(standardRadio).toHaveAttribute('aria-checked', 'true');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' }),
    ).toBeInTheDocument();

    // 1. Default Download passes quality: 'standard' and disables radios while busy
    const downloadBtn = within(dialog).getByRole('button', { name: 'ទាញយកសៀវភៅ (PDF)' });
    await user.click(downloadBtn);
    expect(generateSpy).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      expect.objectContaining({ quality: 'standard' }),
    );
    expect(standardRadio).toBeDisabled();
    expect(printRadio).toBeDisabled();

    // Arrow key while busy inside radiogroup cannot switch quality or turn pages
    const keyEvent = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    radioGroup.dispatchEvent(keyEvent);
    expect(standardRadio).toHaveAttribute('aria-checked', 'true');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'សៀវភៅមុខម្ហូប' }),
    ).toBeInTheDocument();

    resolvePending(outBlob);
    await waitFor(() => {
      expect(standardRadio).not.toBeDisabled();
      expect(printRadio).not.toBeDisabled();
    });

    // 2. Switching to Print via click passes quality: 'print' to both Download and Share
    await user.click(printRadio);
    expect(printRadio).toHaveAttribute('aria-checked', 'true');

    await user.click(downloadBtn);
    await waitFor(() => {
      expect(generateSpy).toHaveBeenNthCalledWith(
        2,
        expect.anything(),
        expect.objectContaining({ quality: 'print' }),
      );
    });

    const shareBtn = within(dialog).getByRole('button', { name: 'ចែករំលែក PDF' });
    await user.click(shareBtn);
    await waitFor(() => {
      expect(generateSpy).toHaveBeenNthCalledWith(
        3,
        expect.anything(),
        expect.objectContaining({ quality: 'print' }),
      );
    });

    // Closing & reopening resets quality cleanly back to 'standard'
    rerender(
      <DigitalBookDialog
        isOpen={false}
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );
    rerender(
      <DigitalBookDialog
        isOpen
        shopInfo={SITE_INFO}
        categories={CATEGORIES}
        dishes={DISHES}
        packages={WEDDING_PACKAGES}
        onClose={() => {}}
      />,
    );

    const reopenedDialog = screen.getByRole('dialog');
    expect(
      within(reopenedDialog).getByRole('radio', { name: 'ស្តង់ដារ (150 DPI)' }),
    ).toHaveAttribute('aria-checked', 'true');
  });
});
