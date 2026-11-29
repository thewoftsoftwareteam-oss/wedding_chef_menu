import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE_INFO } from '../../data/site';
import type { ShopInfo } from '../../types/menu';
import type { ResolvedWeddingPackage } from '../packages/resolvePackages';
import { buildHandoffSummary, type HandoffSummary } from './handoffSummary';
import { canSharePdfFile, PDF_FILENAME, sharePdfFile } from './pdfActions';
import {
  buildPdfDocumentContent,
  generateMenuSummaryPdfBlob,
  segmentGraphemes,
  wrapTextLines,
} from './pdfSummary';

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
});
