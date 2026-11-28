import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShopInfo } from '../../types/menu';
import { buildHandoffSummary } from './handoffSummary';
import { canSharePdfFile, PDF_FILENAME, sharePdfFile } from './pdfActions';
import {
  buildPdfDocumentContent,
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
            name: 'ញាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
            categoryId: 'salads',
            image: '/images/dishes/salads-480.webp',
            imageAlt: 'ញាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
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
        name: 'ញាំបង្គារជើងមាន់-សាច់មាន់មឹកត្រយ៉ូងចេក',
        categoryName: 'ញាំ និងភ្លា',
      },
    ]);
    expect(doc.disclaimer).toContain('មិនមែនវិក្កយបត្រទូទាត់');
    expect(JSON.stringify(doc)).not.toMatch(/[$៛]|USD|KHR|paid|receipt/i);
  });

  it('wraps Khmer text cleanly on grapheme boundaries without splitting subscripts mid-cluster', () => {
    const sample = 'ញាំបង្គារជើងមាន់';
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
