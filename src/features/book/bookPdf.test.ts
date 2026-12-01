import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
import { SITE_INFO } from '../../data/site';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import { PDF_A4_HEIGHT_PX, PDF_A4_WIDTH_PX, PDF_PALETTE } from '../../utils/pdfCanvas';
import { buildDigitalBookModel } from './bookModel';
import {
  BOOK_PDF_FILENAME,
  type BookPdfProgress,
  collectUniqueBookImageUrls,
  generateDigitalBookPdfBlob,
} from './bookPdf';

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

function createTrackedCanvasContext() {
  const drawnTexts: string[] = [];
  const fillStylesUsed: string[] = [];
  let currentFillStyle = '';

  const ctx = {
    get fillStyle() {
      return currentFillStyle;
    },
    set fillStyle(value: string) {
      currentFillStyle = value;
      if (typeof value === 'string') {
        fillStylesUsed.push(value);
      }
    },
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textBaseline: 'alphabetic' as CanvasTextBaseline,
    textAlign: 'left' as CanvasTextAlign,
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
    fillText: vi.fn((text: string) => {
      drawnTexts.push(String(text));
    }),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    drawnTexts,
    fillStylesUsed,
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

    // Every page encoded via JPEG 0.85 and added to jsPDF
    expect(toDataUrlCalls).toHaveLength(model.totalPages);
    expect(toDataUrlCalls.every((c) => c.type === 'image/jpeg' && c.quality === 0.85)).toBe(true);
    expect(mockAddPage).toHaveBeenCalledTimes(model.totalPages - 1);
    expect(mockAddImage).toHaveBeenCalledTimes(model.totalPages);
    expect(mockSetProperties).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'សៀវភៅមុខម្ហូប' }),
    );

    // Verify cover, TOC, continuation category marker, back cover contacts, and zero prices
    const allRenderedText = tracker.drawnTexts.join('\n');
    expect(allRenderedText).toContain('សៀវភៅមុខម្ហូប');
    expect(allRenderedText).toContain('មាតិកាសៀវភៅមុខម្ហូប');
    expect(allRenderedText).toContain('ម្ហូបឆា (ត)');
    expect(allRenderedText).toContain(SITE_INFO.ownerName);
    expect(allRenderedText).toContain(`@${SITE_INFO.telegramUsername}`);
    for (const phone of SITE_INFO.phones) {
      expect(allRenderedText).toContain(phone);
    }
    for (const address of SITE_INFO.addresses) {
      expect(allRenderedText).toContain(address);
    }
    expect(allRenderedText).not.toMatch(/[$៛]|រៀល|USD|KHR|paid|receipt/i);

    // Progress must be monotonic from >0 up to 100
    expect(progressEvents.length).toBeGreaterThan(model.totalPages);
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

  it('builds the full real catalog book model with package & category pagination parity', async () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });

    const tracker = createTrackedCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(tracker.ctx);
    const dataUrlSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValue('data:image/jpeg;base64,full');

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

    const blob = await generateDigitalBookPdfBlob(model, { baseUrl: '/' });
    expect(blob).toBeInstanceOf(Blob);
    expect(dataUrlSpy).toHaveBeenCalledTimes(model.totalPages);
    expect(mockAddImage).toHaveBeenCalledTimes(model.totalPages);
    const renderedText = tracker.drawnTexts.join('\n');
    expect(renderedText).toContain('ឈុតម្ហូបអាពាហ៍ពិពាហ៍');
    expect(renderedText).toContain('៨. បង្អែមលតឆិត');
    expect(renderedText).toContain('៧. តុងយ៉ាំបង្កង');
    expect(renderedText).toContain('៦. ស្ងោរជ្រក់បង្គា');
    expect(renderedText).not.toContain('175-8');
    expect(renderedText).not.toMatch(/[$៛]|រៀល|USD|KHR|paid|receipt/i);
    expect(PDF_A4_WIDTH_PX).toBe(1240);
    expect(PDF_A4_HEIGHT_PX).toBe(1754);
  });
});
