import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_INFO } from '../../data/site';
import type { ShopInfo } from '../../types/menu';
import { PDF_A4_HEIGHT_PX, PDF_A4_WIDTH_PX } from '../../utils/pdfCanvas';
import type { ResolvedWeddingPackage } from '../packages/resolvePackages';
import { buildHandoffSummary, type HandoffSummary } from './handoffSummary';
import { canSharePdfFile, PDF_FILENAME, sharePdfFile } from './pdfActions';
import {
  buildPdfDocumentContent,
  generateMenuSummaryPdfBlob,
  segmentGraphemes,
  wrapTextLines,
} from './pdfSummary';

const mockAddPage = vi.fn();
const mockAddImage = vi.fn();
const mockSetProperties = vi.fn();
const mockOutput = vi.fn(() => new Blob(['%PDF-1.4 mock-summary'], { type: 'application/pdf' }));
const mockJsPdfCtor = vi.fn(() => ({
  addPage: mockAddPage,
  addImage: mockAddImage,
  setProperties: mockSetProperties,
  output: mockOutput,
}));

vi.mock('jspdf', () => ({
  jsPDF: mockJsPdfCtor,
}));

const SHOP_INFO: ShopInfo = {
  shopName: 'សេវាកម្មធ្វើម្ហូប កែវ ប៊ុនសុង',
  menuTitle: 'តារាងរាយមុខម្ហូបរោងការ',
  tagline: 'ខេត្តសៀមរាប',
  ownerName: 'កែវ ប៊ុនសុង',
  phones: ['092 98 23 00', '012 67 30 49'],
  addresses: ['សៀមរាប'],
  serviceNotes: ['ទទួលធ្វើម្ហូបគ្រប់ពិធី'],
  telegramUsername: 'vannceo',
  fallbackImage: '/images/fallback.webp',
};

const SAMPLE_PACKAGE: ResolvedWeddingPackage = {
  id: 'pkg-traditional',
  name: 'កញ្ចប់មង្គលការប្រពៃណី',
  image: '/images/packages/traditional-480.webp',
  imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
  order: 1,
  isPublished: true,
  dishes: [
    {
      id: 'dish-02',
      name: 'គ្រឿងក្លែមសាមគ្គី',
      categoryId: 'appetizers',
      image: '/images/dishes/appetizers-480.webp',
      imageAlt: 'គ្រឿងក្លែមសាមគ្គី',
      order: 2,
      isPublished: true,
    },
    {
      id: 'dish-78',
      name: 'ញាំបង្គាជើងមាន់',
      categoryId: 'salads',
      image: '/images/dishes/salads-480.webp',
      imageAlt: 'ញាំបង្គាជើងមាន់',
      order: 78,
      isPublished: true,
    },
  ],
};

describe('pdfSummary & pdfActions', () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('builds structured Khmer PDF content without prices or receipt wording', () => {
    const summary = buildHandoffSummary(
      [
        {
          dish: {
            id: 'dish-01',
            name: 'ប្រហិតស្រួយ',
            categoryId: 'appetizers',
            image: '/images/dishes/appetizers-480.webp',
            imageAlt: 'ប្រហិតស្រួយ',
            order: 1,
            isPublished: true,
          },
          categoryName: 'ម្ហូបបំពង និងគ្រឿងក្លែម',
        },
        {
          dish: {
            id: 'dish-03',
            name: 'ញាំបង្គាជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
            categoryId: 'salads',
            image: '/images/dishes/salads-480.webp',
            imageAlt: 'ញាំបង្គាជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
            order: 3,
            isPublished: true,
          },
          categoryName: 'ញាំ និងភ្លា',
        },
      ],
      {
        guestName: '  សុខ ចាន់ដា  ',
        contact: '092 98 23 00',
        eventDate: '',
        eventLocation: 'ស្រុកបន្ទាយស្រី',
        note: 'មិនដាក់ម្ទេស',
      },
      SHOP_INFO,
    );

    expect(summary).not.toBeNull();
    const doc = buildPdfDocumentContent(summary!, SHOP_INFO);

    expect(doc.title).toBe('សន្លឹកមុខម្ហូប');
    expect(doc.shopName).toBe(SHOP_INFO.shopName);
    expect(doc.ownerLine).toContain('កែវ ប៊ុនសុង');
    expect(doc.phonesLine).toContain('092 98 23 00');
    expect(doc.totalLabel).toBe('សរុបមុខម្ហូប៖ ២ មុខ');
    expect(doc.headerBadgeLabel).toBe('សរុប ២ មុខ');
    expect(doc.packageRows).toEqual([]);
    expect(doc.inquiryRows).toEqual([
      { label: 'ឈ្មោះភ្ញៀវ', value: 'សុខ ចាន់ដា' },
      { label: 'លេខទំនាក់ទំនង', value: '092 98 23 00' },
      { label: 'ទីកន្លែងកម្មវិធី', value: 'ស្រុកបន្ទាយស្រី' },
      { label: 'កំណត់សម្គាល់', value: 'មិនដាក់ម្ទេស' },
    ]);
    expect(doc.dishRows).toEqual([
      { orderLabel: '១.', name: 'ប្រហិតស្រួយ', categoryName: 'ម្ហូបបំពង និងគ្រឿងក្លែម' },
      {
        orderLabel: '២.',
        name: 'ញាំបង្គាជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
        categoryName: 'ញាំ និងភ្លា',
      },
    ]);
    expect(doc.disclaimer).toContain('មិនមែនវិក្កយបត្រទូទាត់');
    expect(JSON.stringify(doc)).not.toMatch(/[$៛]|USD|KHR|paid|receipt/i);
  });

  it('builds PDF content for package-only and mixed package + dish summaries without prices', () => {
    const pkgOnlySummary = buildHandoffSummary([], {}, SHOP_INFO, [SAMPLE_PACKAGE])!;
    const pkgOnlyDoc = buildPdfDocumentContent(pkgOnlySummary, SHOP_INFO);
    expect(pkgOnlyDoc.totalLabel).toBe('សរុប៖ ១ ឈុត');
    expect(pkgOnlyDoc.headerBadgeLabel).toBe('សរុប ១ ឈុត');
    expect(pkgOnlyDoc.packageRows).toEqual([
      {
        orderLabel: '១.',
        name: 'កញ្ចប់មង្គលការប្រពៃណី',
        dishCountLabel: '២ មុខ',
        dishNames: ['គ្រឿងក្លែមសាមគ្គី', 'ញាំបង្គាជើងមាន់'],
      },
    ]);
    expect(pkgOnlyDoc.dishRows).toEqual([]);

    const mixedSummary = buildHandoffSummary(
      [
        {
          dish: {
            id: 'dish-01',
            name: 'ប្រហិតស្រួយ',
            categoryId: 'appetizers',
            image: '/images/dishes/appetizers-480.webp',
            imageAlt: 'ប្រហិតស្រួយ',
            order: 1,
            isPublished: true,
          },
          categoryName: 'ម្ហូបបំពង និងគ្រឿងក្លែម',
        },
      ],
      {},
      SHOP_INFO,
      [SAMPLE_PACKAGE],
    )!;
    const mixedDoc = buildPdfDocumentContent(mixedSummary, SHOP_INFO);
    expect(mixedDoc.totalLabel).toBe('សរុប៖ ១ ឈុត • ១ មុខ');
    expect(mixedDoc.headerBadgeLabel).toBe('សរុប ១ ឈុត • ១ មុខ');
    expect(mixedDoc.packageRows).toHaveLength(1);
    expect(mixedDoc.dishRows).toHaveLength(1);
    expect(JSON.stringify(mixedDoc)).not.toMatch(/[$៛]|USD|KHR|paid|receipt/i);
  });

  it('rejects empty selection before PDF generation while permitting package-only summaries past empty guard', async () => {
    const emptySummary: HandoffSummary = {
      title: 'សន្លឹកមុខម្ហូប',
      shopName: SHOP_INFO.shopName,
      ownerName: SHOP_INFO.ownerName,
      phones: SHOP_INFO.phones,
      packages: [],
      packageCount: 0,
      dishes: [],
      totalCount: 0,
      inquiry: {},
    };
    await expect(generateMenuSummaryPdfBlob(emptySummary, SHOP_INFO)).rejects.toThrow(
      'Cannot generate PDF for an empty selection',
    );

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const pkgOnlySummary = buildHandoffSummary([], {}, SHOP_INFO, [SAMPLE_PACKAGE])!;
    await expect(generateMenuSummaryPdfBlob(pkgOnlySummary, SHOP_INFO)).rejects.toThrow(
      'Canvas 2D context is unavailable',
    );
  });

  it('wraps Khmer text cleanly on grapheme boundaries without splitting subscripts mid-cluster', () => {
    const sample = 'ញាំបង្គាជើងមាន់';
    const graphemes = segmentGraphemes(sample);
    // Coeng subscript cluster e.g. 'ង្គ' stays intact as one grapheme cluster or grouped cleanly
    expect(graphemes.join('')).toBe(sample);
    expect(graphemes.some((g) => g.includes('\u17D2'))).toBe(true);

    const lines = wrapTextLines(sample, 40, (str) => segmentGraphemes(str).length * 10);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(sample);
    for (const line of lines) {
      expect(line.startsWith('\u17D2')).toBe(false);
    }
  });

  it('formats all 4 SITE_INFO phone numbers without price wording and wraps cleanly under constrained width', () => {
    const summary = buildHandoffSummary([], {}, SITE_INFO, [SAMPLE_PACKAGE])!;
    const doc = buildPdfDocumentContent(summary, SITE_INFO);

    expect(doc.phonesLine).toBe(
      'លេខទូរស័ព្ទ៖ 092 98 23 00 / 012 67 30 49 / 0888 98 23 00 / 096 49 78 343',
    );
    expect(JSON.stringify(doc)).not.toMatch(/[$៛]|USD|KHR|paid|receipt/i);

    const measure = (sample: string) => sample.length * 10;
    const wrapped = wrapTextLines(doc.phonesLine, 450, measure);
    expect(wrapped.length).toBeGreaterThan(1);
    for (const line of wrapped) {
      expect(measure(line)).toBeLessThanOrEqual(450);
    }
    expect(wrapped.join(' ')).toBe(doc.phonesLine);
    for (const phone of SITE_INFO.phones) {
      expect(wrapped.some((line) => line.includes(phone))).toBe(true);
    }
  });

  it('checks Web Share support safely and treats AbortError as cancelled instead of error', async () => {
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      configurable: true,
    });
    expect(canSharePdfFile()).toBe(false);

    const canShareMock = vi.fn().mockReturnValue(true);
    const shareMock = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('User cancelled'), { name: 'AbortError' }))
      .mockResolvedValueOnce(undefined);

    Object.defineProperty(navigator, 'canShare', {
      value: canShareMock,
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: shareMock,
      configurable: true,
    });

    expect(canSharePdfFile()).toBe(true);
    expect(PDF_FILENAME).toBe('សន្លឹកមុខម្ហូប.pdf');

    const summary = buildHandoffSummary(
      [
        {
          dish: {
            id: 'dish-01',
            name: 'ប្រហិតស្រួយ',
            categoryId: 'appetizers',
            image: '/images/dishes/appetizers-480.webp',
            imageAlt: 'ប្រហិតស្រួយ',
            order: 1,
            isPublished: true,
          },
        },
      ],
      {},
      SHOP_INFO,
    )!;

    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    await expect(sharePdfFile(blob, summary)).resolves.toBe('cancelled');
    await expect(sharePdfFile(blob, summary)).resolves.toBe('shared');
  });

  it('defaults generateMenuSummaryPdfBlob to 300 DPI print PNG across multi-page overflows and supports standard 150 DPI override', async () => {
    const manyDishes = Array.from({ length: 30 }, (_, index) => ({
      dish: {
        id: `dish-${index + 1}`,
        name: `មុខម្ហូបសង្ខេបទី ${index + 1}`,
        categoryId: 'appetizers',
        image: '/images/fallback.webp',
        imageAlt: `មុខម្ហូបសង្ខេបទី ${index + 1}`,
        order: index + 1,
        isPublished: true,
      },
      categoryName: 'អាហារសាមគ្គី',
    }));
    const multiPageSummary = buildHandoffSummary(
      manyDishes,
      {
        guestName: 'សុខ ចាន់ដា',
        contact: '092 98 23 00',
        eventLocation: 'សៀមរាប',
        note: 'សម្រាប់ពិធីមង្គលការ',
      },
      SHOP_INFO,
      [SAMPLE_PACKAGE],
    )!;

    const createCanvasTracker = () => {
      const canvases: HTMLCanvasElement[] = [];
      const setTransformCalls: unknown[][] = [];
      const toDataUrlTypes: Array<string | undefined> = [];
      const originalCreateElement = document.createElement.bind(document);

      const spy = vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
        const el = originalCreateElement(tagName);
        if (tagName.toLowerCase() === 'canvas') {
          const canvasEl = el as HTMLCanvasElement;
          canvases.push(canvasEl);
          const ctx = {
            canvas: canvasEl,
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            font: '',
            textBaseline: 'alphabetic' as CanvasTextBaseline,
            textAlign: 'left' as CanvasTextAlign,
            imageSmoothingEnabled: false,
            imageSmoothingQuality: 'low' as ImageSmoothingQuality,
            setTransform: vi.fn((...args: unknown[]) => setTransformCalls.push(args)),
            fillRect: vi.fn(),
            strokeRect: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            stroke: vi.fn(),
            setLineDash: vi.fn(),
            fillText: vi.fn(),
            measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
          } as unknown as CanvasRenderingContext2D;
          vi.spyOn(canvasEl, 'getContext').mockReturnValue(ctx);
          vi.spyOn(canvasEl, 'toDataURL').mockImplementation((type) => {
            toDataUrlTypes.push(type);
            return `data:image/png;base64,summary-${toDataUrlTypes.length}`;
          });
        }
        return el;
      }) as typeof document.createElement);

      return { canvases, setTransformCalls, toDataUrlTypes, spy };
    };

    // 1. Default quality ('print') -> 300 DPI (2480x3508) across initial + overflow pages, lossless PNG
    const printTracker = createCanvasTracker();
    const printBlob = await generateMenuSummaryPdfBlob(multiPageSummary, SHOP_INFO);
    expect(printBlob).toBeInstanceOf(Blob);
    expect(printTracker.canvases.length).toBeGreaterThanOrEqual(2);
    expect(printTracker.canvases.every((c) => c.width === 2480 && c.height === 3508)).toBe(true);
    expect(printTracker.setTransformCalls).toEqual(
      Array.from({ length: printTracker.canvases.length }, () => [2, 0, 0, 2, 0, 0]),
    );
    expect(printTracker.toDataUrlTypes).toEqual(
      Array.from({ length: printTracker.canvases.length }, () => 'image/png'),
    );
    expect(mockAddPage).toHaveBeenCalledTimes(printTracker.canvases.length - 1);
    expect(mockAddImage).toHaveBeenCalledTimes(printTracker.canvases.length);
    expect(mockAddImage).toHaveBeenCalledWith(
      expect.stringMatching(/^data:image\/png;base64,summary-/),
      'PNG',
      0,
      0,
      210,
      297,
      undefined,
      'FAST',
    );

    printTracker.spy.mockRestore();
    vi.clearAllMocks();

    // 2. Explicit { quality: 'standard' } -> 150 DPI (1240x1754) lossless PNG
    const stdTracker = createCanvasTracker();
    const stdBlob = await generateMenuSummaryPdfBlob(multiPageSummary, SHOP_INFO, {
      quality: 'standard',
    });
    expect(stdBlob).toBeInstanceOf(Blob);
    expect(stdTracker.canvases.length).toBeGreaterThanOrEqual(2);
    expect(
      stdTracker.canvases.every(
        (c) => c.width === PDF_A4_WIDTH_PX && c.height === PDF_A4_HEIGHT_PX,
      ),
    ).toBe(true);
    expect(stdTracker.setTransformCalls).toEqual(
      Array.from({ length: stdTracker.canvases.length }, () => [1, 0, 0, 1, 0, 0]),
    );
    expect(stdTracker.toDataUrlTypes.every((type) => type === 'image/png')).toBe(true);
  });
});
