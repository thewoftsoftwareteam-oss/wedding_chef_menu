import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
import { SITE_INFO } from '../../data/site';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import { PDF_A4_HEIGHT_PX, PDF_A4_WIDTH_PX, PDF_PALETTE } from '../../utils/pdfCanvas';
import { buildDigitalBookModel } from './bookModel';
import {
  BOOK_PDF_FILENAME,
  type BookPdfProgress,
  collectUniqueBookImageUrls,
  generateDigitalBookPdfBlob,
  resolveBookImagePath,
} from './bookPdf';
import { buildDigitalBookPdfLayout } from './bookPdfLayout';

const mockAddPage = vi.fn();
const mockAddImage = vi.fn();
const mockSetProperties = vi.fn();
const mockOutput = vi.fn(() => new Blob(['%PDF-1.4 mock-catalog'], { type: 'application/pdf' }));
const mockJsPdfCtor = vi.fn(() => ({
  addPage: mockAddPage,
  addImage: mockAddImage,
  setProperties: mockSetProperties,
  output: mockOutput,
}));

vi.mock('jspdf', () => ({
  jsPDF: mockJsPdfCtor,
}));

function parseFontSizePx(font: string): number {
  const match = /(\d+(?:\.\d+)?)px/i.exec(font);
  return match ? Number(match[1]) : 0;
}

function createTrackedCanvasContext() {
  const drawnTexts: string[] = [];
  const drawnEntries: Array<{ text: string; font: string }> = [];
  const fillStylesUsed: string[] = [];
  let currentFillStyle = '';
  let currentFont = '';
  const createLinearGradient = vi.fn();
  const createRadialGradient = vi.fn();
  const setTransform = vi.fn();

  const ctx = {
    canvas: undefined as unknown as HTMLCanvasElement,
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low' as ImageSmoothingQuality,
    get fillStyle() {
      return currentFillStyle;
    },
    set fillStyle(value: string) {
      currentFillStyle = value;
      if (typeof value === 'string') {
        fillStylesUsed.push(value);
      }
    },
    get font() {
      return currentFont;
    },
    set font(value: string) {
      currentFont = value;
    },
    strokeStyle: '',
    lineWidth: 1,
    textBaseline: 'alphabetic' as CanvasTextBaseline,
    textAlign: 'left' as CanvasTextAlign,
    setTransform,
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    rect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient,
    createRadialGradient,
    fillText: vi.fn((text: string) => {
      const value = String(text);
      drawnTexts.push(value);
      drawnEntries.push({ text: value, font: currentFont });
    }),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    drawnTexts,
    drawnEntries,
    fillStylesUsed,
    createLinearGradient,
    createRadialGradient,
    setTransform,
  };
}

describe('bookPdf', () => {
  const originalImage = globalThis.Image;

  afterEach(() => {
    globalThis.Image = originalImage;
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('resolves BASE_URL image paths and deduplicates identical URLs across fallback, packages, and dishes', () => {
    const categories: Category[] = [{ id: 'cat-1', name: 'អាហារសាមគ្គី', order: 1 }];
    const dishes: Dish[] = [
      {
        id: 'd1',
        name: 'ម្ហូប ១',
        categoryId: 'cat-1',
        image: '/images/dishes/shared.webp',
        imageAlt: 'ម្ហូប ១',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'ម្ហូប ២',
        categoryId: 'cat-1',
        image: '/images/dishes/shared.webp',
        imageAlt: 'ម្ហូប ២',
        order: 2,
        isPublished: true,
      },
      {
        id: 'd3',
        name: 'ម្ហូប ៣',
        categoryId: 'cat-1',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូប ៣',
        order: 3,
        isPublished: true,
      },
    ];
    const packages: WeddingPackage[] = [
      {
        id: 'p1',
        name: 'ឈុត ១',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុត ១',
        dishIds: ['d1'],
        order: 1,
        isPublished: true,
      },
      {
        id: 'p2',
        name: 'ឈុត ២',
        image: '/images/packages/p2-480.webp',
        imageAlt: 'ឈុត ២',
        dishIds: ['d2'],
        order: 2,
        isPublished: true,
      },
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages,
    });

    const { urls, fallbackUrl } = collectUniqueBookImageUrls(model, '/wedding_chef_menu/');
    expect(fallbackUrl).toBe('/wedding_chef_menu/images/fallback.webp');
    expect(urls).toEqual([
      '/wedding_chef_menu/images/fallback.webp',
      '/wedding_chef_menu/images/packages/p2-480.webp',
      '/wedding_chef_menu/images/dishes/shared.webp',
    ]);
  });

  it('rejects an empty book model safely', async () => {
    const emptyModel = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: [],
      packages: [],
    });

    await expect(
      generateDigitalBookPdfBlob({ ...emptyModel, pages: [], totalPages: 0 }),
    ).rejects.toThrow('Cannot generate PDF for an empty book model');
  });

  it('reuses ONE offscreen A4 canvas, bounds concurrent image loads (<= 6), encodes JPEG 0.85, sets title, emits monotonic progress, and renders zero gradients or prices', async () => {
    const categories: Category[] = [{ id: 'cat-1', name: 'ម្ហូបឆា', order: 1 }];
    const dishes: Dish[] = Array.from({ length: 14 }, (_, idx) => ({
      id: `d-${idx + 1}`,
      name: `មុខម្ហូបពិសេស ${idx + 1}`,
      categoryId: 'cat-1',
      image: `/images/dishes/d-${idx + 1}.webp`,
      imageAlt: `មុខម្ហូបពិសេស ${idx + 1}`,
      order: idx + 1,
      isPublished: true,
    }));
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages: [],
      dishesPerPage: 6,
    });

    const tracker = createTrackedCanvasContext();
    const originalCreateElement = document.createElement.bind(document);
    let createdCanvases = 0;
    const toDataUrlCalls: Array<{ type?: string; quality?: number }> = [];

    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        createdCanvases += 1;
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(tracker.ctx);
        vi.spyOn(el as HTMLCanvasElement, 'toDataURL').mockImplementation((type, quality) => {
          toDataUrlCalls.push({ type, quality });
          return `data:image/jpeg;base64,page-${toDataUrlCalls.length}`;
        });
      }
      return el;
    }) as typeof document.createElement);

    let inFlightImages = 0;
    let maxInFlightImages = 0;
    const loadedUrls: string[] = [];

    class MockBoundedImage {
      decoding = '';
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _src = '';

      set src(value: string) {
        this._src = value;
        loadedUrls.push(value);
        inFlightImages += 1;
        maxInFlightImages = Math.max(maxInFlightImages, inFlightImages);
        setTimeout(() => {
          inFlightImages -= 1;
          this.onload?.();
        }, 2);
      }

      get src() {
        return this._src;
      }

      decode() {
        return Promise.resolve();
      }
    }

    globalThis.Image = MockBoundedImage as unknown as typeof Image;

    const progressEvents: BookPdfProgress[] = [];
    const blob = await generateDigitalBookPdfBlob(model, {
      baseUrl: '/wedding_chef_menu/',
      onProgress: (p) => progressEvents.push(p),
    });

    expect(BOOK_PDF_FILENAME).toBe('សៀវភៅមុខម្ហូប.pdf');
    expect(blob).toBeInstanceOf(Blob);
    expect(createdCanvases).toBe(1);
    expect(maxInFlightImages).toBeGreaterThan(1);
    expect(maxInFlightImages).toBeLessThanOrEqual(6);
    expect(loadedUrls).toHaveLength(15); // fallback + 14 unique dishes
    expect(loadedUrls.every((url) => url.startsWith('/wedding_chef_menu/images/'))).toBe(true);

    const layout = buildDigitalBookPdfLayout(model);

    // Every page encoded via JPEG 0.85 and added to jsPDF
    expect(toDataUrlCalls).toHaveLength(layout.totalPages);
    expect(toDataUrlCalls.every((c) => c.type === 'image/jpeg' && c.quality === 0.85)).toBe(true);
    expect(mockAddPage).toHaveBeenCalledTimes(layout.totalPages - 1);
    expect(mockAddImage).toHaveBeenCalledTimes(layout.totalPages);
    expect(mockSetProperties).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'សៀវភៅមុខម្ហូប' }),
    );
    expect(tracker.createLinearGradient).not.toHaveBeenCalled();
    expect(tracker.createRadialGradient).not.toHaveBeenCalled();
    expect(tracker.fillStylesUsed.every((style) => !/gradient/i.test(style))).toBe(true);

    // Verify cover, TOC, continuation category marker, back cover contacts, and zero prices
    const allRenderedText = tracker.drawnTexts.join('\n');
    expect(allRenderedText).toContain('សៀវភៅមុខម្ហូប');
    expect(allRenderedText).toContain('មាតិកាសៀវភៅមុខម្ហូប');
    expect(allRenderedText).toContain('ម្ហូបឆា (ត)');
    expect(allRenderedText).toContain(SITE_INFO.ownerName);
    expect(allRenderedText).toContain('Telegram: 096 49 78 343');
    expect(allRenderedText).not.toContain('@+');
    for (const phone of SITE_INFO.phones) {
      expect(allRenderedText).toContain(phone);
    }
    for (const address of SITE_INFO.addresses) {
      expect(allRenderedText).toContain(address);
    }
    expect(allRenderedText).not.toMatch(/[$៛]|រៀល|USD|KHR|paid|receipt/i);

    // Progress must be monotonic from >0 up to 100 and report continuous layout totalPages
    expect(progressEvents.length).toBeGreaterThan(layout.totalPages);
    expect(progressEvents.every((p) => p.totalPages === layout.totalPages)).toBe(true);
    expect(progressEvents[progressEvents.length - 1].percent).toBe(100);
    for (let i = 1; i < progressEvents.length; i += 1) {
      expect(progressEvents[i].percent).toBeGreaterThanOrEqual(progressEvents[i - 1].percent);
    }
  });

  it('falls back cleanly when primary images fail to load/decode and draws solid #f3efe9 card tile when fallback also fails', async () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: [{ id: 'cat-1', name: 'អាហារសាមគ្គី', order: 1 }],
      dishes: [
        {
          id: 'd1',
          name: 'ម្ហូបរូបខូច',
          categoryId: 'cat-1',
          image: '/images/dishes/broken.webp',
          imageAlt: 'ម្ហូបរូបខូច',
          order: 1,
          isPublished: true,
        },
        {
          id: 'd2',
          name: 'ម្ហូបដេកូដខូច',
          categoryId: 'cat-1',
          image: '/images/dishes/decode-fail.webp',
          imageAlt: 'ម្ហូបដេកូដខូច',
          order: 2,
          isPublished: true,
        },
      ],
      packages: [
        {
          id: 'pkg-1',
          name: 'ឈុតសាកល្បង',
          image: '/images/packages/broken-pkg.webp',
          imageAlt: 'ឈុតសាកល្បង',
          dishIds: ['d1', 'd2'],
          order: 1,
          isPublished: true,
        },
      ],
    });

    // Scenario A: primary dish/package images fail (onerror & decode reject), while fallback.webp succeeds
    const trackerA = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(trackerA.ctx);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,ok');

    class FallbackWorkingImage {
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _url = '';

      set src(url: string) {
        this._url = url;
        queueMicrotask(() => {
          if (url.includes('broken')) {
            this.onerror?.();
          } else {
            this.onload?.();
          }
        });
      }

      decode() {
        if (this._url.includes('decode-fail')) {
          return Promise.reject(new Error('Corrupt WebP'));
        }
        return Promise.resolve();
      }
    }

    globalThis.Image = FallbackWorkingImage as unknown as typeof Image;

    await expect(generateDigitalBookPdfBlob(model, { baseUrl: '/' })).resolves.toBeInstanceOf(Blob);
    expect(trackerA.ctx.drawImage).toHaveBeenCalled();
    expect(trackerA.drawnTexts).not.toContain('គ្មានរូបភាព');

    // Scenario B: ALL images (including fallback.webp) fail -> solid #f3efe9 tile rendered cleanly
    const trackerB = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(trackerB.ctx);

    class AllBrokenImage {
      naturalWidth = 0;
      naturalHeight = 0;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;

      set src(_url: string) {
        queueMicrotask(() => {
          this.onerror?.();
        });
      }
    }

    globalThis.Image = AllBrokenImage as unknown as typeof Image;

    await expect(generateDigitalBookPdfBlob(model, { baseUrl: '/' })).resolves.toBeInstanceOf(Blob);
    expect(trackerB.ctx.drawImage).not.toHaveBeenCalled();
    expect(trackerB.fillStylesUsed).toContain(PDF_PALETTE.subtle);
    expect(trackerB.drawnTexts).toContain('គ្មានរូបភាព');
  });

  it('packs multiple small categories on one A4 page, renders descriptions, aligns TOC pages, and continues numbering across (ត)', async () => {
    const categories: Category[] = [
      { id: 'c1', name: 'ប្រភេទខ្លី ១', order: 1 },
      { id: 'c2', name: 'ប្រភេទវែងបន្ត', order: 2 },
    ];
    const dishes: Dish[] = [
      {
        id: 'd1',
        name: 'ម្ហូបទីមួយ',
        categoryId: 'c1',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូបទីមួយ',
        order: 1,
        isPublished: true,
        description: 'ពិពណ៌នាពិសេសសម្រាប់សាកល្បង',
      },
      {
        id: 'd2',
        name: 'ម្ហូបទីពីរ',
        categoryId: 'c1',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូបទីពីរ',
        order: 2,
        isPublished: true,
      },
      ...Array.from({ length: 8 }, (_, idx) => ({
        id: `c2-d-${idx + 1}`,
        name: `ម្ហូបប្រភេទទី២-${idx + 1}`,
        categoryId: 'c2',
        image: '/images/fallback.webp',
        imageAlt: `ម្ហូបប្រភេទទី២-${idx + 1}`,
        order: 10 + idx,
        isPublished: true,
      })),
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages: [],
    });
    const layout = buildDigitalBookPdfLayout(model);
    expect(model.totalPages).toBe(6);
    expect(layout.totalPages).toBe(5);
    expect(layout.totalPages).toBeLessThan(model.totalPages);

    const tracker = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(tracker.ctx);
    const pageTexts: string[][] = [];
    let cursor = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
      pageTexts.push(tracker.drawnTexts.slice(cursor));
      cursor = tracker.drawnTexts.length;
      return `data:image/jpeg;base64,p-${pageTexts.length}`;
    });

    class ReadyImage {
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_url: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = ReadyImage as unknown as typeof Image;

    await generateDigitalBookPdfBlob(model, { baseUrl: '/' });

    expect(pageTexts).toHaveLength(5);
    expect(tracker.createLinearGradient).not.toHaveBeenCalled();
    expect(tracker.createRadialGradient).not.toHaveBeenCalled();

    // TOC page (p2) must point both c1 and c2 to shared page 3
    const tocText = pageTexts[1].join('\n');
    expect(tocText).toContain('សរុប ៥ ទំព័រ');
    expect(tocText.match(/ទំព័រ ៣/g)?.length).toBeGreaterThanOrEqual(2);

    // Page 3 shares c1 + c2 start (១..៤)
    const p3Text = pageTexts[2].join('\n');
    expect(p3Text).toContain('ប្រភេទខ្លី ១');
    expect(p3Text).toContain('ពិពណ៌នាពិសេសសម្រាប់សាកល្បង');
    expect(p3Text).toContain('ប្រភេទវែងបន្ត');
    expect(p3Text).not.toContain('ប្រភេទវែងបន្ត (ត)');
    expect(p3Text).toContain('៤.');
    expect(p3Text).toContain('ម្ហូបប្រភេទទី២-4');

    // Page 4 continues c2 with (ត) and dishes ៥..៨
    const p4Text = pageTexts[3].join('\n');
    expect(p4Text).toContain('ប្រភេទវែងបន្ត (ត)');
    expect(p4Text).toContain('៥.');
    expect(p4Text).toContain('ម្ហូបប្រភេទទី២-5');
    expect(p4Text).toContain('៨.');
    expect(p4Text).toContain('ម្ហូបប្រភេទទី២-8');
  });

  it('builds the full real catalog book with continuous category flow, TOC parity, all 123 dishes, and zero gradients or prices', async () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });
    const layout = buildDigitalBookPdfLayout(model);
    expect(layout.totalPages).toBe(27);
    expect(layout.totalPages).toBeLessThan(model.totalPages);

    const tracker = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(tracker.ctx);
    const pageTexts: string[][] = [];
    const pageEntries: Array<Array<{ text: string; font: string }>> = [];
    let cursor = 0;
    const dataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockImplementation(() => {
        pageTexts.push(tracker.drawnTexts.slice(cursor));
        pageEntries.push(tracker.drawnEntries.slice(cursor));
        cursor = tracker.drawnTexts.length;
        return `data:image/jpeg;base64,full-${pageTexts.length}`;
      });

    class FastImage {
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_url: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = FastImage as unknown as typeof Image;

    const progressEvents: BookPdfProgress[] = [];
    const blob = await generateDigitalBookPdfBlob(model, {
      baseUrl: '/',
      onProgress: (p) => progressEvents.push(p),
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(dataUrlSpy).toHaveBeenCalledTimes(layout.totalPages);
    expect(pageTexts).toHaveLength(layout.totalPages);
    expect(mockAddPage).toHaveBeenCalledTimes(layout.totalPages - 1);
    expect(mockAddImage).toHaveBeenCalledTimes(layout.totalPages);
    expect(progressEvents.every((p) => p.totalPages === layout.totalPages)).toBe(true);
    expect(tracker.createLinearGradient).not.toHaveBeenCalled();
    expect(tracker.createRadialGradient).not.toHaveBeenCalled();
    expect(tracker.fillStylesUsed.every((style) => !/gradient/i.test(style))).toBe(true);

    // Every page footer displays accurate ទំព័រ X / Y matching compacted totalPages with boosted 19px font
    const totalKhmer = toKhmerDigits(layout.totalPages);
    pageTexts.forEach((lines, index) => {
      const footerLabel = `ទំព័រ ${toKhmerDigits(index + 1)} / ${totalKhmer}`;
      expect(lines.join('\n')).toContain(footerLabel);
      const footerEntry = pageEntries[index].find((entry) => entry.text === footerLabel);
      expect(footerEntry).toBeDefined();
      expect(parseFontSizePx(footerEntry!.font)).toBeGreaterThanOrEqual(19);
    });

    // Cover page upgraded typography
    const coverEntries = pageEntries[0];
    expect(
      parseFontSizePx(coverEntries.find((entry) => entry.text === SITE_INFO.shopName)!.font),
    ).toBeGreaterThanOrEqual(30);
    expect(
      parseFontSizePx(coverEntries.find((entry) => entry.text === SITE_INFO.menuTitle)!.font),
    ).toBeGreaterThanOrEqual(38);
    expect(
      parseFontSizePx(coverEntries.find((entry) => entry.text === SITE_INFO.tagline)!.font),
    ).toBeGreaterThanOrEqual(26);
    expect(
      parseFontSizePx(
        coverEntries.find((entry) => entry.text.includes(SITE_INFO.ownerName))!.font,
      ),
    ).toBeGreaterThanOrEqual(30);
    expect(
      parseFontSizePx(
        coverEntries.find((entry) => entry.text === 'Telegram: 096 49 78 343')!.font,
      ),
    ).toBeGreaterThanOrEqual(24);
    expect(
      parseFontSizePx(
        coverEntries.find((entry) => entry.text.includes(SITE_INFO.phones[0]))!.font,
      ),
    ).toBeGreaterThanOrEqual(22);

    // Inner pages (Pages 2..26) render header shopName and title at >= 22px
    for (let pageIdx = 1; pageIdx < layout.totalPages - 1; pageIdx += 1) {
      const entries = pageEntries[pageIdx];
      const headerShopEntry = entries.find((entry) => entry.text === SITE_INFO.shopName);
      const headerTitleEntry = entries.find((entry) => entry.text === 'សៀវភៅមុខម្ហូប');
      expect(parseFontSizePx(headerShopEntry!.font)).toBeGreaterThanOrEqual(22);
      expect(parseFontSizePx(headerTitleEntry!.font)).toBeGreaterThanOrEqual(22);
    }

    // TOC page lists compacted page total, exact first page, 28px titles, and 22px pills/counts
    const tocText = pageTexts[1].join('\n');
    const tocEntries = pageEntries[1];
    expect(tocText).toContain(`សរុប ${totalKhmer} ទំព័រ`);
    for (const entry of layout.tocEntries) {
      expect(tocText).toContain(entry.title);
      expect(tocText).toContain(`ទំព័រ ${toKhmerDigits(entry.pageNumber)}`);
      const titleEntry = tocEntries.find((item) => item.text === entry.title);
      expect(titleEntry).toBeDefined();
      expect(parseFontSizePx(titleEntry!.font)).toBe(28);
      const pagePillEntry = tocEntries.find(
        (item) => item.text === `ទំព័រ ${toKhmerDigits(entry.pageNumber)}`,
      );
      expect(parseFontSizePx(pagePillEntry!.font)).toBe(22);
      if (entry.kind === 'category') {
        const targetPageLines = pageTexts[entry.pageNumber - 1];
        expect(targetPageLines).toContain(entry.title);
      }
    }

    // Packages Pages 3-4: 32px titles, 20px pills, 24px items, and all 8 + 7 + 6 dish items unclipped
    const packagePages = layout.pages.filter((page) => page.kind === 'packages');
    expect(packagePages).toHaveLength(2);
    for (const pkgPage of packagePages) {
      const entries = pageEntries[pkgPage.pageNumber - 1];
      for (const pkg of pkgPage.packages) {
        const pkgTitleEntry = entries.find((entry) => entry.text === pkg.name);
        expect(pkgTitleEntry).toBeDefined();
        expect(parseFontSizePx(pkgTitleEntry!.font)).toBe(32);

        const pkgCountEntry = entries.find(
          (entry) => entry.text === `${toKhmerDigits(pkg.dishNames.length)} មុខ`,
        );
        expect(pkgCountEntry).toBeDefined();
        expect(parseFontSizePx(pkgCountEntry!.font)).toBe(20);

        pkg.dishNames.forEach((dishName, idx) => {
          const itemLabel = `${toKhmerDigits(idx + 1)}. ${dishName}`;
          const dishItemEntry = entries.find((entry) => entry.text === itemLabel);
          expect(dishItemEntry).toBeDefined();
          expect(parseFontSizePx(dishItemEntry!.font)).toBe(24);
        });
      }
    }

    // Verify all 123 published dishes render across category-flow pages with 32px banners, 20px badges, and 30px dish names
    const publishedDishes = DISHES.filter((d) => d.isPublished);
    expect(publishedDishes).toHaveLength(123);

    const flowPages = layout.pages.filter((page) => page.kind === 'category-flow');
    const flowTextJoined = flowPages
      .map((page) => pageTexts[page.pageNumber - 1].join('\n'))
      .join('\n');

    for (const flowPage of flowPages) {
      const entriesOnPage = pageEntries[flowPage.pageNumber - 1];
      const textOnPage = pageTexts[flowPage.pageNumber - 1].join('\n');
      for (const section of flowPage.sections) {
        const expectedHeading = section.isContinuation
          ? `${section.category.name} (ត)`
          : section.category.name;
        expect(pageTexts[flowPage.pageNumber - 1]).toContain(expectedHeading);
        const bannerEntry = entriesOnPage.find((entry) => entry.text === expectedHeading);
        expect(bannerEntry).toBeDefined();
        expect(parseFontSizePx(bannerEntry!.font)).toBe(32);

        const badgeEntry = entriesOnPage.find(
          (entry) => entry.text === `${toKhmerDigits(section.categoryDishTotal)} មុខ`,
        );
        expect(badgeEntry).toBeDefined();
        expect(parseFontSizePx(badgeEntry!.font)).toBe(20);

        section.dishes.forEach((dish, idx) => {
          const prefix = `${toKhmerDigits(section.startDishIndex + idx + 1)}.`;
          expect(textOnPage).toContain(prefix);
          expect(textOnPage).toContain(dish.name);
          const dishNameEntry = entriesOnPage.find((entry) => entry.text.trim() === dish.name);
          expect(dishNameEntry).toBeDefined();
          expect(parseFontSizePx(dishNameEntry!.font)).toBe(30);
        });
      }
    }

    for (const dish of publishedDishes) {
      expect(flowTextJoined).toContain(dish.name);
    }

    // Back Cover upgraded shopName (>= 28px), ownerName (>= 26px), and Telegram phone label without @+
    const backCoverEntries = pageEntries[layout.totalPages - 1];
    expect(
      parseFontSizePx(backCoverEntries.find((entry) => entry.text === SITE_INFO.shopName)!.font),
    ).toBeGreaterThanOrEqual(28);
    expect(
      parseFontSizePx(
        backCoverEntries.find((entry) => entry.text === `អ្នកទទួលបន្ទុក៖ ${SITE_INFO.ownerName}`)!
          .font,
      ),
    ).toBeGreaterThanOrEqual(26);
    expect(
      backCoverEntries.find((entry) => entry.text === 'Telegram: 096 49 78 343'),
    ).toBeDefined();

    // Split categories show (ត); single-section categories never show (ត)
    expect(flowTextJoined).toContain('អាហារសាមគ្គី (ត)');
    expect(flowTextJoined).toContain('ញាំ និងភ្លា (ត)');
    expect(flowTextJoined).toContain('ម្ហូបឆា (ត)');
    expect(flowTextJoined).toContain('ម្ហូបពិសេស និងដុត/ចំហុយ (ត)');
    expect(flowTextJoined).toContain('សម្ល និងស៊ុប (ត)');
    expect(flowTextJoined).toContain('បង្អែម (ត)');
    expect(flowTextJoined).toContain('ភេសជ្ជៈ និងកាហ្វេ (ត)');
    expect(flowTextJoined).not.toContain('ម្ហូបបន្ថែម និងនំ (ត)');
    expect(flowTextJoined).not.toContain('បាយស បាយឆា (ត)');

    const renderedText = tracker.drawnTexts.join('\n');
    expect(renderedText).toContain('ឈុតម្ហូបអាពាហ៍ពិពាហ៍');
    expect(renderedText).toContain('៨. បង្អែមលតឆិត');
    expect(renderedText).toContain('នំចេកបុក');
    expect(renderedText).toContain('នំអន្សមចេកនិងជ្រូកតូច');
    expect(renderedText).toContain('សាច់ជ្រូកលីងជ្រក់សណ្ដែកស្វាយ');
    expect(renderedText).toContain('ត្រីជប៉ុនបំពងទឹកម្រេច');
    expect(renderedText).toContain('ចំហុយកន្ធាយខ្ទឹមស');
    expect(renderedText).toContain('១.\n Ice Americano');
    expect(renderedText).toContain('២.\n Ice Cappuccino');
    expect(renderedText).toContain('៣.\n Ice Latte');
    expect(renderedText).toContain('៤.\n តែក្រហម');
    expect(renderedText).toContain('៥.\n តែក្រូចឆ្មា');
    expect(renderedText).toContain('៦.\n តែបៃតង');
    expect(renderedText).toContain('៧.\n ផាសិនទឹកដោះគោ');
    expect(renderedText).toContain('៨.\n ផាសិនសូដា');
    expect(renderedText).toContain('៧. តុងយ៉ាំបង្កង');
    expect(renderedText).toContain('៦. ស្ងោរជ្រក់បង្គា');
    expect(renderedText).not.toContain('175-8');
    expect(renderedText).not.toContain('ទាខៃ');
    expect(renderedText).not.toContain('ម្ជូរទឹកដូង');
    expect(renderedText).not.toContain('បានគាត់ត្រ');
    expect(renderedText).not.toContain('ខ្ទី');
    expect(renderedText).not.toContain('នំចែកបុក');
    expect(renderedText).not.toContain('ចំហ៊ុយ');
    expect(renderedText).not.toContain('@+');
    expect(renderedText).not.toMatch(/[$៛]|រៀល|USD|KHR|paid|receipt/i);
    expect(PDF_A4_WIDTH_PX).toBe(1240);
    expect(PDF_A4_HEIGHT_PX).toBe(1754);
  });

  it('gracefully steps down dish, oversized package, and >13-entry TOC fonts without clipping', async () => {
    const manyCategories: Category[] = Array.from({ length: 14 }, (_, idx) => ({
      id: `cat-${idx + 1}`,
      name: `ប្រភេទទី ${idx + 1}`,
      order: idx + 1,
    }));
    const customDishes: Dish[] = Array.from({ length: 22 }, (_, idx) => ({
      id: `cd-${idx + 1}`,
      name:
        idx === 0
          ? 'ម្ហូបឈ្មោះវែងពិសេស សម្រាប់សាកល្បងការចុះបន្ទាត់បីបន្ទាត់ និងការកាត់បន្ថយទំហំអក្សរដោយសុវត្ថិភាព'
          : `ម្ហូបសាកល្បងទី ${idx + 1}`,
      categoryId: `cat-${(idx % 14) + 1}`,
      image: '/images/fallback.webp',
      imageAlt: `ម្ហូបសាកល្បងទី ${idx + 1}`,
      order: idx + 1,
      isPublished: true,
      ...(idx === 0 ? { description: 'ពិពណ៌នាបន្ថែម' } : {}),
    }));
    const customPackages: WeddingPackage[] = [
      {
        id: 'oversized-a',
        name: 'ឈុតធំពិសេស ក',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតធំពិសេស ក',
        dishIds: customDishes.map((d) => d.id),
        order: 1,
        isPublished: true,
      },
      {
        id: 'oversized-b',
        name: 'ឈុតតូច ខ',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតតូច ខ',
        dishIds: customDishes.slice(0, 2).map((d) => d.id),
        order: 2,
        isPublished: true,
      },
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: manyCategories,
      dishes: customDishes,
      packages: customPackages,
      packagesPerPage: 2,
    });
    // Force both packages onto one page to exercise oversized custom package height guard
    const modelForcedSinglePkgPage = {
      ...model,
      pages: model.pages.map((page, idx) =>
        page.kind === 'packages' && idx === 2
          ? {
              ...page,
              packages: model.pages
                .filter((p) => p.kind === 'packages')
                .flatMap((p) => p.packages),
            }
          : page,
      ),
    };

    const tracker = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(tracker.ctx);
    const pageEntries: Array<Array<{ text: string; font: string }>> = [];
    let cursor = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
      pageEntries.push(tracker.drawnEntries.slice(cursor));
      cursor = tracker.drawnEntries.length;
      return `data:image/jpeg;base64,edge-${pageEntries.length}`;
    });

    class ReadyImage {
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_url: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = ReadyImage as unknown as typeof Image;

    await generateDigitalBookPdfBlob(modelForcedSinglePkgPage, { baseUrl: '/' });

    // Compact TOC (> 13 entries) drops entry titles cleanly to 25px (or 22px)
    const tocCatEntry = pageEntries[1].find((entry) => entry.text === 'ប្រភេទទី 1');
    expect(tocCatEntry).toBeDefined();
    expect(parseFontSizePx(tocCatEntry!.font)).toBe(25);

    // Oversized 22-dish package steps down from 24px so ALL 22 items render on Page 3 without clipping
    const pkgPageEntries = pageEntries[2];
    for (let i = 0; i < 22; i += 1) {
      const prefix = `${toKhmerDigits(i + 1)}.`;
      const found = pkgPageEntries.find((entry) => entry.text.startsWith(prefix));
      expect(found).toBeDefined();
      expect(parseFontSizePx(found!.font)).toBeLessThan(24);
    }

    // Long dish name with description steps down below 30px without clipping
    const longDishPrefixEntries = tracker.drawnEntries.filter(
      (entry) =>
        entry.text.includes('ម្ហូបឈ្មោះវែងពិសេស') || entry.text.includes('សុវត្ថិភាព'),
    );
    expect(longDishPrefixEntries.length).toBeGreaterThanOrEqual(2);
    expect(longDishPrefixEntries.every((entry) => parseFontSizePx(entry.font) <= 27)).toBe(true);
  });

  it('renders @username Telegram label cleanly on Cover and Back Cover for username fixtures and omits blank targets', async () => {
    const categories: Category[] = [{ id: 'cat-1', name: 'អាហារសាមគ្គី', order: 1 }];
    const dishes: Dish[] = [
      {
        id: 'd1',
        name: 'ប្រហិតស្រួយ',
        categoryId: 'cat-1',
        image: '/images/fallback.webp',
        imageAlt: 'ប្រហិតស្រួយ',
        order: 1,
        isPublished: true,
      },
    ];

    class ReadyImage {
      naturalWidth = 480;
      naturalHeight = 360;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_url: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = ReadyImage as unknown as typeof Image;

    const trackerUsername = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(trackerUsername.ctx);
    const usernamePages: string[][] = [];
    let cursor = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
      usernamePages.push(trackerUsername.drawnTexts.slice(cursor));
      cursor = trackerUsername.drawnTexts.length;
      return 'data:image/jpeg;base64,user';
    });

    const usernameModel = buildDigitalBookModel({
      shopInfo: { ...SITE_INFO, telegramUsername: '@vannceo' },
      categories,
      dishes,
      packages: [],
    });
    await generateDigitalBookPdfBlob(usernameModel, { baseUrl: '/' });

    expect(usernamePages[0]).toContain('Telegram: @vannceo');
    expect(usernamePages[usernamePages.length - 1]).toContain('Telegram: @vannceo');

    const trackerBlank = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(trackerBlank.ctx);
    const blankModel = buildDigitalBookModel({
      shopInfo: { ...SITE_INFO, telegramUsername: '' },
      categories,
      dishes,
      packages: [],
    });
    await generateDigitalBookPdfBlob(blankModel, { baseUrl: '/' });

    expect(trackerBlank.drawnTexts.some((t) => t.startsWith('Telegram:'))).toBe(false);
  });

  it('selects -960.webp in print mode with fallback to image when image960 is missing, uses 2480x3508 scale=2 canvas across all pages and JPEG 0.92', async () => {
    expect(
      resolveBookImagePath(
        { image: ' /images/dishes/d-480.webp ', image960: ' /images/dishes/d-960.webp ' },
        'standard',
      ),
    ).toBe('/images/dishes/d-480.webp');
    expect(
      resolveBookImagePath(
        { image: ' /images/dishes/d-480.webp ', image960: ' /images/dishes/d-960.webp ' },
        'print',
      ),
    ).toBe('/images/dishes/d-960.webp');
    expect(
      resolveBookImagePath({ image: '/images/fallback.webp', image960: '   ' }, 'print'),
    ).toBe('/images/fallback.webp');
    expect(resolveBookImagePath({ image: '/images/fallback.webp' }, 'print')).toBe(
      '/images/fallback.webp',
    );

    const categories: Category[] = [{ id: 'cat-1', name: 'អាហារសាមគ្គី', order: 1 }];
    const dishes: Dish[] = [
      {
        id: 'd1',
        name: 'ម្ហូបរូប 960',
        categoryId: 'cat-1',
        image: '/images/dishes/d1-480.webp',
        image960: '/images/dishes/d1-960.webp',
        imageAlt: 'ម្ហូបរូប 960',
        order: 1,
        isPublished: true,
      },
      {
        id: 'd2',
        name: 'ម្ហូបគ្មាន 960',
        categoryId: 'cat-1',
        image: '/images/dishes/d2-480.webp',
        imageAlt: 'ម្ហូបគ្មាន 960',
        order: 2,
        isPublished: true,
      },
    ];
    const packages: WeddingPackage[] = [
      {
        id: 'p1',
        name: 'ឈុត 960',
        image: '/images/packages/p1-480.webp',
        image960: '/images/packages/p1-960.webp',
        imageAlt: 'ឈុត 960',
        dishIds: ['d1'],
        order: 1,
        isPublished: true,
      },
      {
        id: 'p2',
        name: 'ឈុត Fallback',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុត Fallback',
        dishIds: ['d2'],
        order: 2,
        isPublished: true,
      },
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages,
    });

    const stdCollected = collectUniqueBookImageUrls(model, '/wedding_chef_menu/', 'standard');
    expect(stdCollected.urls).toEqual([
      '/wedding_chef_menu/images/fallback.webp',
      '/wedding_chef_menu/images/packages/p1-480.webp',
      '/wedding_chef_menu/images/dishes/d1-480.webp',
      '/wedding_chef_menu/images/dishes/d2-480.webp',
    ]);

    const printCollected = collectUniqueBookImageUrls(model, '/wedding_chef_menu/', 'print');
    expect(printCollected.urls).toEqual([
      '/wedding_chef_menu/images/fallback.webp',
      '/wedding_chef_menu/images/packages/p1-960.webp',
      '/wedding_chef_menu/images/dishes/d1-960.webp',
      '/wedding_chef_menu/images/dishes/d2-480.webp',
    ]);

    const tracker = createTrackedCanvasContext();
    const originalCreateElement = document.createElement.bind(document);
    let createdCanvases = 0;
    let createdCanvasEl!: HTMLCanvasElement;
    const toDataUrlCalls: Array<{ type?: string; quality?: number }> = [];

    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        createdCanvases += 1;
        createdCanvasEl = el as HTMLCanvasElement;
        (tracker.ctx as unknown as { canvas: HTMLCanvasElement }).canvas = createdCanvasEl;
        vi.spyOn(createdCanvasEl, 'getContext').mockReturnValue(tracker.ctx);
        vi.spyOn(createdCanvasEl, 'toDataURL').mockImplementation((type, quality) => {
          toDataUrlCalls.push({ type, quality });
          return `data:image/jpeg;base64,print-${toDataUrlCalls.length}`;
        });
      }
      return el;
    }) as typeof document.createElement);

    const loadedUrls: string[] = [];
    class PrintImage {
      naturalWidth = 960;
      naturalHeight = 720;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(url: string) {
        loadedUrls.push(url);
        queueMicrotask(() => this.onload?.());
      }
      decode() {
        return Promise.resolve();
      }
    }
    globalThis.Image = PrintImage as unknown as typeof Image;

    const blob = await generateDigitalBookPdfBlob(model, {
      baseUrl: '/wedding_chef_menu/',
      quality: 'print',
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(createdCanvases).toBe(1);
    expect(createdCanvasEl.width).toBe(2480);
    expect(createdCanvasEl.height).toBe(3508);
    expect(tracker.ctx.imageSmoothingEnabled).toBe(true);
    expect(tracker.ctx.imageSmoothingQuality).toBe('high');

    // Initial createA4PageCanvas + every page draw reset must maintain scale = 2 transform (never 1)
    const layout = buildDigitalBookPdfLayout(model);
    expect(tracker.setTransform).toHaveBeenCalledTimes(layout.totalPages + 1);
    expect(tracker.setTransform.mock.calls).toEqual(
      Array.from({ length: layout.totalPages + 1 }, () => [2, 0, 0, 2, 0, 0]),
    );

    expect(loadedUrls).toEqual(printCollected.urls);
    expect(toDataUrlCalls).toHaveLength(layout.totalPages);
    expect(toDataUrlCalls.every((c) => c.type === 'image/jpeg' && c.quality === 0.92)).toBe(true);
    expect(mockAddImage).toHaveBeenCalledTimes(layout.totalPages);
    expect(mockAddImage).toHaveBeenCalledWith(
      expect.stringMatching(/^data:image\/jpeg;base64,print-/),
      'JPEG',
      0,
      0,
      210,
      297,
      undefined,
      'FAST',
    );
  });

  it('builds the full real catalog book in 300 DPI print mode with -960.webp dish photos and zero gradients or prices', async () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });
    const layout = buildDigitalBookPdfLayout(model);

    const tracker = createTrackedCanvasContext();
    const originalCreateElement = document.createElement.bind(document);
    let createdCanvasEl!: HTMLCanvasElement;
    const toDataUrlCalls: Array<{ type?: string; quality?: number }> = [];

    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        createdCanvasEl = el as HTMLCanvasElement;
        (tracker.ctx as unknown as { canvas: HTMLCanvasElement }).canvas = createdCanvasEl;
        vi.spyOn(createdCanvasEl, 'getContext').mockReturnValue(tracker.ctx);
        vi.spyOn(createdCanvasEl, 'toDataURL').mockImplementation((type, quality) => {
          toDataUrlCalls.push({ type, quality });
          return `data:image/jpeg;base64,full-print-${toDataUrlCalls.length}`;
        });
      }
      return el;
    }) as typeof document.createElement);

    const loadedUrls: string[] = [];
    class ReadyPrintImage {
      naturalWidth = 960;
      naturalHeight = 720;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(url: string) {
        loadedUrls.push(url);
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = ReadyPrintImage as unknown as typeof Image;

    const blob = await generateDigitalBookPdfBlob(model, {
      baseUrl: '/wedding_chef_menu/',
      quality: 'print',
    });

    expect(blob).toBeInstanceOf(Blob);
    expect(createdCanvasEl.width).toBe(2480);
    expect(createdCanvasEl.height).toBe(3508);
    expect(tracker.setTransform).toHaveBeenCalledTimes(layout.totalPages + 1);
    expect(tracker.setTransform.mock.calls.every((args) => args[0] === 2 && args[3] === 2)).toBe(
      true,
    );
    expect(toDataUrlCalls).toHaveLength(layout.totalPages);
    expect(toDataUrlCalls.every((c) => c.type === 'image/jpeg' && c.quality === 0.92)).toBe(true);
    expect(loadedUrls.filter((u) => u.endsWith('-960.webp'))).toHaveLength(120);
    expect(loadedUrls).toContain('/wedding_chef_menu/images/fallback.webp');
    expect(loadedUrls.some((u) => u.endsWith('-480.webp'))).toBe(false);
    expect(tracker.createLinearGradient).not.toHaveBeenCalled();
    expect(tracker.createRadialGradient).not.toHaveBeenCalled();
    expect(tracker.fillStylesUsed.every((style) => !/gradient/i.test(style))).toBe(true);
    expect(tracker.drawnTexts.join('\n')).not.toMatch(/[$៛]|រៀល|USD|KHR|paid|receipt/i);
  });
});
