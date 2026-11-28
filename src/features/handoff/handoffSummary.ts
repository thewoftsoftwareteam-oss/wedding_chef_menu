import type { EventInquiry, ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import { formatSelectionCountLabel, type BasketDishItem } from '../basket/basketLogic';
import type { ResolvedWeddingPackage } from '../packages/resolvePackages';

export type NormalizedEventInquiry = {
  guestName?: string;
  contact?: string;
  eventDate?: string;
  eventLocation?: string;
  note?: string;
};

export type HandoffSummaryPackage = {
  order: number;
  id: string;
  name: string;
  dishNames: readonly string[];
};

export type HandoffSummaryDish = {
  order: number;
  id: string;
  name: string;
  categoryName?: string;
};

export type HandoffSummary = {
  title: string;
  shopName: string;
  ownerName: string;
  phones: readonly string[];
  packages: readonly HandoffSummaryPackage[];
  packageCount: number;
  dishes: readonly HandoffSummaryDish[];
  totalCount: number;
  inquiry: NormalizedEventInquiry;
};

function trimOptional(value?: string): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function buildHandoffSummary(
  items: readonly BasketDishItem[],
  inquiry: EventInquiry,
  shopInfo: ShopInfo,
  packages: readonly ResolvedWeddingPackage[] = [],
): HandoffSummary | null {
  if (items.length === 0 && packages.length === 0) {
    return null;
  }

  return {
    title: 'សន្លឹកមុខម្ហូប',
    shopName: shopInfo.shopName,
    ownerName: shopInfo.ownerName,
    phones: shopInfo.phones,
    packages: packages.map((pkg, index) => ({
      order: index + 1,
      id: pkg.id,
      name: pkg.name,
      dishNames: pkg.dishes.map((dish) => dish.name),
    })),
    packageCount: packages.length,
    dishes: items.map((item, index) => ({
      order: index + 1,
      id: item.dish.id,
      name: item.dish.name,
      categoryName: item.categoryName,
    })),
    totalCount: items.length + packages.length,
    inquiry: {
      guestName: trimOptional(inquiry.guestName),
      contact: trimOptional(inquiry.contact),
      eventDate: trimOptional(inquiry.eventDate),
      eventLocation: trimOptional(inquiry.eventLocation),
      note: trimOptional(inquiry.note),
    },
  };
}

export function formatHandoffMessage(summary: HandoffSummary): string {
  const lines: string[] = [
    `${summary.title} — ${summary.shopName}`,
    `ជូនចុងភៅ៖ ${summary.ownerName}`,
  ];

  const inquiryLines: string[] = [];
  if (summary.inquiry.guestName) {
    inquiryLines.push(`ឈ្មោះភ្ញៀវ៖ ${summary.inquiry.guestName}`);
  }
  if (summary.inquiry.contact) {
    inquiryLines.push(`លេខទំនាក់ទំនង៖ ${summary.inquiry.contact}`);
  }
  if (summary.inquiry.eventDate) {
    inquiryLines.push(`ថ្ងៃកម្មវិធី៖ ${summary.inquiry.eventDate}`);
  }
  if (summary.inquiry.eventLocation) {
    inquiryLines.push(`ទីកន្លែង៖ ${summary.inquiry.eventLocation}`);
  }
  if (summary.inquiry.note) {
    inquiryLines.push(`កំណត់សម្គាល់៖ ${summary.inquiry.note}`);
  }

  if (inquiryLines.length > 0) {
    lines.push('', ...inquiryLines);
  }

  const selectionLabel = formatSelectionCountLabel(summary.dishes.length, summary.packageCount);

  if (summary.packages.length > 0) {
    lines.push('', `បញ្ជីដែលបានរើស (សរុប ${selectionLabel})៖`, '', 'ឈុតម្ហូបរោងការដែលបានរើស៖');
    summary.packages.forEach((pkg) => {
      lines.push(
        `${toKhmerDigits(pkg.order)}. ${pkg.name} (${toKhmerDigits(pkg.dishNames.length)} មុខ)`,
      );
      pkg.dishNames.forEach((dishName, dishIdx) => {
        lines.push(`   - ${toKhmerDigits(dishIdx + 1)}. ${dishName}`);
      });
    });

    if (summary.dishes.length > 0) {
      lines.push('', 'មុខម្ហូបរើសបន្ថែម៖');
      summary.dishes.forEach((dish) => {
        const categorySuffix = dish.categoryName ? ` (${dish.categoryName})` : '';
        lines.push(`${toKhmerDigits(dish.order)}. ${dish.name}${categorySuffix}`);
      });
    }
  } else {
    lines.push(
      '',
      `បញ្ជីមុខម្ហូបដែលបានរើស (សរុប ${selectionLabel})៖`,
      ...summary.dishes.map((dish) => {
        const categorySuffix = dish.categoryName ? ` (${dish.categoryName})` : '';
        return `${toKhmerDigits(dish.order)}. ${dish.name}${categorySuffix}`;
      }),
    );
  }

  lines.push('', 'សម្គាល់៖ នេះជាបញ្ជីមុខម្ហូបសម្រាប់ពិគ្រោះជាមួយចុងភៅ។');

  return lines.join('\n');
}
