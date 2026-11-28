import { describe, expect, it } from 'vitest';
import type { ShopInfo } from '../../types/menu';
import type { BasketDishItem } from '../basket/basketLogic';
import type { ResolvedWeddingPackage } from '../packages/resolvePackages';
import { buildHandoffSummary, formatHandoffMessage } from './handoffSummary';

const SHOP_INFO: ShopInfo = {
  shopName: 'សេវាកម្មធ្វើម្ហូប កែវ ប៊ុនសុង',
  menuTitle: 'តារាងរាយមុខម្ហូបរោងការ',
  tagline: 'ខេត្តសៀមរាប',
  ownerName: 'កែវ ប៊ុនសុង',
  phones: ['092 98 23 00'],
  addresses: ['សៀមរាប'],
  serviceNotes: ['ទទួលធ្វើម្ហូបគ្រប់ពិធី'],
  telegramUsername: 'vannceo',
  fallbackImage: '/images/fallback.webp',
};

const SAMPLE_ITEMS: BasketDishItem[] = [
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
      id: 'dish-04',
      name: 'ភ្លាបង្គា',
      categoryId: 'salads',
      image: '/images/dishes/salads-480.webp',
      imageAlt: 'ភ្លាបង្គា',
      order: 4,
      isPublished: true,
    },
    categoryName: 'ញាំ និងភ្លា',
  },
];

const SAMPLE_PACKAGES: ResolvedWeddingPackage[] = [
  {
    id: 'pkg-traditional',
    name: 'កញ្ចប់មង្គលការប្រពៃណី',
    image: '/images/packages/traditional-480.webp',
    imageAlt: 'កញ្ចប់មង្គលការប្រពៃណី',
    order: 1,
    isPublished: true,
    dishes: [SAMPLE_ITEMS[0].dish, SAMPLE_ITEMS[1].dish],
  },
];

describe('handoffSummary', () => {
  it('returns null only when basket has zero dishes and zero packages', () => {
    expect(buildHandoffSummary([], { guestName: 'សុខ' }, SHOP_INFO, [])).toBeNull();
  });

  it('trims optional inquiry fields, omits blanks, and builds single-source Khmer message without prices', () => {
    const summary = buildHandoffSummary(
      SAMPLE_ITEMS,
      {
        guestName: '  ចាន់ ដារ៉ា  ',
        contact: '   ',
        eventDate: '2026-12-20',
        eventLocation: '',
        note: '  សូមធ្វើមិនសូវហឹរ  ',
      },
      SHOP_INFO,
    );

    expect(summary).not.toBeNull();
    expect(summary?.title).toBe('សន្លឹកមុខម្ហូប');
    expect(summary?.packageCount).toBe(0);
    expect(summary?.totalCount).toBe(2);
    expect(summary?.inquiry).toEqual({
      guestName: 'ចាន់ ដារ៉ា',
      contact: undefined,
      eventDate: '2026-12-20',
      eventLocation: undefined,
      note: 'សូមធ្វើមិនសូវហឹរ',
    });

    const msg = formatHandoffMessage(summary!);
    expect(msg).toContain('សន្លឹកមុខម្ហូប');
    expect(msg).toContain(SHOP_INFO.shopName);
    expect(msg).toContain('ឈ្មោះភ្ញៀវ៖ ចាន់ ដារ៉ា');
    expect(msg).toContain('ថ្ងៃកម្មវិធី៖ 2026-12-20');
    expect(msg).toContain('កំណត់សម្គាល់៖ សូមធ្វើមិនសូវហឹរ');
    expect(msg).not.toContain('លេខទំនាក់ទំនង៖');
    expect(msg).not.toContain('ទីកន្លែង៖');
    expect(msg).toContain('សរុប ២ មុខ');
    expect(msg).toContain('១. ប្រហិតស្រួយ (ម្ហូបបំពង និងគ្រឿងក្លែម)');
    expect(msg).toContain('២. ភ្លាបង្គា (ញាំ និងភ្លា)');
    expect(msg).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រ|ទូទាត់/);
  });

  it('builds package-only and mixed package + dish handoff summaries without prices or receipts', () => {
    const packageOnlySummary = buildHandoffSummary([], {}, SHOP_INFO, SAMPLE_PACKAGES);
    expect(packageOnlySummary).not.toBeNull();
    expect(packageOnlySummary?.packageCount).toBe(1);
    expect(packageOnlySummary?.totalCount).toBe(1);

    const pkgOnlyMsg = formatHandoffMessage(packageOnlySummary!);
    expect(pkgOnlyMsg).toContain('សរុប ១ ឈុត');
    expect(pkgOnlyMsg).toContain('ឈុតម្ហូបរោងការដែលបានរើស៖');
    expect(pkgOnlyMsg).toContain('១. កញ្ចប់មង្គលការប្រពៃណី (២ មុខ)');
    expect(pkgOnlyMsg).toContain('   - ១. ប្រហិតស្រួយ');
    expect(pkgOnlyMsg).toContain('   - ២. ភ្លាបង្គា');
    expect(pkgOnlyMsg).not.toContain('មុខម្ហូបរើសបន្ថែម៖');
    expect(pkgOnlyMsg).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រ|ទូទាត់/);

    const mixedSummary = buildHandoffSummary(SAMPLE_ITEMS, {}, SHOP_INFO, SAMPLE_PACKAGES);
    expect(mixedSummary?.packageCount).toBe(1);
    expect(mixedSummary?.totalCount).toBe(3);

    const mixedMsg = formatHandoffMessage(mixedSummary!);
    expect(mixedMsg).toContain('សរុប ១ ឈុត • ២ មុខ');
    expect(mixedMsg).toContain('ឈុតម្ហូបរោងការដែលបានរើស៖');
    expect(mixedMsg).toContain('មុខម្ហូបរើសបន្ថែម៖');
    expect(mixedMsg).toContain('១. ប្រហិតស្រួយ (ម្ហូបបំពង និងគ្រឿងក្លែម)');
    expect(mixedMsg).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រ|ទូទាត់/);
  });
});
