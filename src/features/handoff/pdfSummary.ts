import type { ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import {
  createA4PageCanvas,
  createTextMeasurer,
  drawPdfFooterStrip,
  ensurePdfFontsLoaded,
  PDF_A4_HEIGHT_PX,
  PDF_A4_WIDTH_PX,
  PDF_FONT_FAMILY,
  PDF_PALETTE,
  PDF_QUALITY_CONFIG,
  type PdfQuality,
  segmentGraphemes,
  wrapTextLines,
} from '../../utils/pdfCanvas';
import { formatSelectionCountLabel } from '../basket/basketLogic';
import type { HandoffSummary } from './handoffSummary';

export { segmentGraphemes, wrapTextLines };

export type PdfInquiryRow = {
  label: string;
  value: string;
};

export type PdfPackageRow = {
  orderLabel: string;
  name: string;
  dishCountLabel: string;
  dishNames: readonly string[];
};

export type PdfDishRow = {
  orderLabel: string;
  name: string;
  categoryName?: string;
};

export type PdfDocumentContent = {
  title: string;
  shopName: string;
  ownerLine: string;
  phonesLine: string;
  inquiryRows: PdfInquiryRow[];
  totalLabel: string;
  headerBadgeLabel: string;
  packageRows: PdfPackageRow[];
  dishRows: PdfDishRow[];
  disclaimer: string;
};

const MARGIN_X = 88;
const CONTENT_WIDTH = PDF_A4_WIDTH_PX - MARGIN_X * 2;
const MARGIN_TOP = 84;
const FOOTER_RESERVE = 88;
const MAX_CONTENT_Y = PDF_A4_HEIGHT_PX - FOOTER_RESERVE;

export function buildPdfDocumentContent(
  summary: HandoffSummary,
  shopInfo: ShopInfo,
): PdfDocumentContent {
  const inquiryRows: PdfInquiryRow[] = [];
  if (summary.inquiry.guestName) {
    inquiryRows.push({ label: 'ឈ្មោះភ្ញៀវ', value: summary.inquiry.guestName });
  }
  if (summary.inquiry.contact) {
    inquiryRows.push({ label: 'លេខទំនាក់ទំនង', value: summary.inquiry.contact });
  }
  if (summary.inquiry.eventDate) {
    inquiryRows.push({ label: 'ថ្ងៃកម្មវិធី', value: summary.inquiry.eventDate });
  }
  if (summary.inquiry.eventLocation) {
    inquiryRows.push({ label: 'ទីកន្លែងកម្មវិធី', value: summary.inquiry.eventLocation });
  }
  if (summary.inquiry.note) {
    inquiryRows.push({ label: 'កំណត់សម្គាល់', value: summary.inquiry.note });
  }

  const selectionLabel = formatSelectionCountLabel(summary.dishes.length, summary.packageCount);
  const totalLabel =
    summary.packageCount > 0 ? `សរុប៖ ${selectionLabel}` : `សរុបមុខម្ហូប៖ ${selectionLabel}`;

  return {
    title: summary.title,
    shopName: summary.shopName,
    ownerLine: `អ្នកទទួលបន្ទុក៖ ${summary.ownerName}`,
    phonesLine: `លេខទូរស័ព្ទ៖ ${shopInfo.phones.join(' / ')}`,
    inquiryRows,
    totalLabel,
    headerBadgeLabel: `សរុប ${selectionLabel}`,
    packageRows: summary.packages.map((pkg) => ({
      orderLabel: `${toKhmerDigits(pkg.order)}.`,
      name: pkg.name,
      dishCountLabel: `${toKhmerDigits(pkg.dishNames.length)} មុខ`,
      dishNames: pkg.dishNames,
    })),
    dishRows: summary.dishes.map((dish) => ({
      orderLabel: `${toKhmerDigits(dish.order)}.`,
      name: dish.name,
      categoryName: dish.categoryName,
    })),
    disclaimer: 'ឯកសារសង្ខេបសម្រាប់ពិគ្រោះជាមួយចុងភៅ — មិនមែនវិក្កយបត្រទូទាត់',
  };
}

function drawContinuationHeader(
  ctx: CanvasRenderingContext2D,
  content: PdfDocumentContent,
): number {
  ctx.font = `600 22px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText(`${content.title} — ${content.shopName}`, MARGIN_X, MARGIN_TOP + 6);

  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, MARGIN_TOP + 26);
  ctx.lineTo(PDF_A4_WIDTH_PX - MARGIN_X, MARGIN_TOP + 26);
  ctx.stroke();

  return MARGIN_TOP + 64;
}

function drawDishTableHeader(ctx: CanvasRenderingContext2D, y: number): number {
  ctx.fillStyle = PDF_PALETTE.accentTint;
  ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, 48);
  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, 48);

  ctx.font = `700 20px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText('ល.រ', MARGIN_X + 18, y + 31);
  ctx.fillText('ឈ្មោះមុខម្ហូប', MARGIN_X + 94, y + 31);
  ctx.fillText('ប្រភេទ', MARGIN_X + 756, y + 31);

  return y + 48;
}

function drawPackageContinuationBar(
  ctx: CanvasRenderingContext2D,
  y: number,
  orderLabel: string,
  name: string,
  measureWidth: (sample: string) => number,
): number {
  const titleFont = `700 19px ${PDF_FONT_FAMILY}`;
  const lines = wrapTextLines(`${orderLabel} ${name} (ត)`, CONTENT_WIDTH - 40, measureWidth);
  const displayLines = lines.length > 0 ? lines : [`${orderLabel} ${name} (ត)`];
  const barHeight = Math.max(44, displayLines.length * 28 + 16);

  ctx.fillStyle = PDF_PALETTE.accentTint;
  ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, barHeight);
  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, barHeight);

  ctx.font = titleFont;
  ctx.fillStyle = PDF_PALETTE.accent;
  displayLines.forEach((line, idx) => {
    ctx.fillText(line, MARGIN_X + 20, y + 29 + idx * 28);
  });

  return y + barHeight;
}

export type GenerateMenuSummaryPdfOptions = {
  quality?: PdfQuality;
};

export async function generateMenuSummaryPdfBlob(
  summary: HandoffSummary,
  shopInfo: ShopInfo,
  options: GenerateMenuSummaryPdfOptions = {},
): Promise<Blob> {
  if (summary.dishes.length === 0 && summary.packages.length === 0) {
    throw new Error('Cannot generate PDF for an empty selection');
  }

  await ensurePdfFontsLoaded();
  const content = buildPdfDocumentContent(summary, shopInfo);
  const quality: PdfQuality = options.quality === 'standard' ? 'standard' : 'print';
  const { scale } = PDF_QUALITY_CONFIG[quality];

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
  const appendPage = () => {
    const page = createA4PageCanvas({ scale });
    pages.push(page);
    return page;
  };
  let current = appendPage();

  const measureWithFont = (font: string) => createTextMeasurer(current.ctx, font);

  let y = MARGIN_TOP + 28;
  current.ctx.font = `700 44px ${PDF_FONT_FAMILY}`;
  current.ctx.fillStyle = PDF_PALETTE.text;
  current.ctx.fillText(content.title, MARGIN_X, y);

  current.ctx.font = `600 20px ${PDF_FONT_FAMILY}`;
  const badgeText = content.headerBadgeLabel;
  const badgeWidth = current.ctx.measureText(badgeText).width + 36;
  const badgeX = PDF_A4_WIDTH_PX - MARGIN_X - badgeWidth;
  current.ctx.fillStyle = PDF_PALETTE.accentTint;
  current.ctx.fillRect(badgeX, y - 34, badgeWidth, 44);
  current.ctx.strokeStyle = PDF_PALETTE.accent;
  current.ctx.lineWidth = 1.5;
  current.ctx.strokeRect(badgeX, y - 34, badgeWidth, 44);
  current.ctx.fillStyle = PDF_PALETTE.accent;
  current.ctx.fillText(badgeText, badgeX + 18, y - 5);

  y += 42;
  current.ctx.font = `600 24px ${PDF_FONT_FAMILY}`;
  current.ctx.fillStyle = PDF_PALETTE.accent;
  for (const line of wrapTextLines(content.shopName, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 34;
  }

  current.ctx.font = `400 20px ${PDF_FONT_FAMILY}`;
  current.ctx.fillStyle = PDF_PALETTE.muted;
  for (const line of wrapTextLines(content.ownerLine, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 30;
  }
  for (const line of wrapTextLines(content.phonesLine, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 30;
  }

  y += 8;
  current.ctx.strokeStyle = PDF_PALETTE.border;
  current.ctx.lineWidth = 2;
  current.ctx.beginPath();
  current.ctx.moveTo(MARGIN_X, y);
  current.ctx.lineTo(PDF_A4_WIDTH_PX - MARGIN_X, y);
  current.ctx.stroke();
  y += 32;

  if (content.inquiryRows.length > 0) {
    current.ctx.font = `700 22px ${PDF_FONT_FAMILY}`;
    current.ctx.fillStyle = PDF_PALETTE.text;
    current.ctx.fillText('ព័ត៌មានភ្ញៀវ និងកម្មវិធី', MARGIN_X, y);
    y += 18;

    const labelWidth = 210;
    const valueWidth = CONTENT_WIDTH - labelWidth - 48;
    const valueFont = `400 20px ${PDF_FONT_FAMILY}`;
    const labelFont = `600 20px ${PDF_FONT_FAMILY}`;

    for (const row of content.inquiryRows) {
      const wrappedValues = wrapTextLines(row.value, valueWidth, measureWithFont(valueFont));
      const rowLines = wrappedValues.length > 0 ? wrappedValues : [row.value];
      const rowHeight = Math.max(40, rowLines.length * 30 + 16);

      if (y + rowHeight > MAX_CONTENT_Y) {
        current = appendPage();
        y = drawContinuationHeader(current.ctx, content);
      }

      current.ctx.fillStyle = PDF_PALETTE.surface;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
      current.ctx.strokeStyle = PDF_PALETTE.border;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

      current.ctx.font = labelFont;
      current.ctx.fillStyle = PDF_PALETTE.muted;
      current.ctx.fillText(`${row.label}៖`, MARGIN_X + 18, y + 30);

      current.ctx.font = valueFont;
      current.ctx.fillStyle = PDF_PALETTE.text;
      rowLines.forEach((line, lineIndex) => {
        current.ctx.fillText(line, MARGIN_X + 24 + labelWidth, y + 30 + lineIndex * 30);
      });

      y += rowHeight;
    }

    y += 40;
  }

  if (content.packageRows.length > 0) {
    if (y + 120 > MAX_CONTENT_Y) {
      current = appendPage();
      y = drawContinuationHeader(current.ctx, content);
    }

    current.ctx.font = `700 24px ${PDF_FONT_FAMILY}`;
    current.ctx.fillStyle = PDF_PALETTE.text;
    current.ctx.fillText('ឈុតម្ហូបរោងការដែលបានរើស', MARGIN_X, y);
    y += 18;

    const pkgOrderFont = `700 21px ${PDF_FONT_FAMILY}`;
    const pkgNameFont = `700 21px ${PDF_FONT_FAMILY}`;
    const pkgCountFont = `700 18px ${PDF_FONT_FAMILY}`;
    const pkgDishFont = `400 19px ${PDF_FONT_FAMILY}`;
    const pkgContFont = `700 19px ${PDF_FONT_FAMILY}`;

    for (const pkg of content.packageRows) {
      const countBoxWidth = Math.ceil(measureWithFont(pkgCountFont)(pkg.dishCountLabel)) + 28;
      const pkgNameColWidth = CONTENT_WIDTH - 80 - countBoxWidth - 36;
      const wrappedNames = wrapTextLines(pkg.name, pkgNameColWidth, measureWithFont(pkgNameFont));
      const pkgNameLines = wrappedNames.length > 0 ? wrappedNames : [pkg.name];
      const pkgHeaderHeight = Math.max(54, pkgNameLines.length * 32 + 22);

      if (y + pkgHeaderHeight + 48 > MAX_CONTENT_Y) {
        current = appendPage();
        y = drawContinuationHeader(current.ctx, content);
      }

      current.ctx.fillStyle = PDF_PALETTE.accentTint;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, pkgHeaderHeight);
      current.ctx.strokeStyle = PDF_PALETTE.border;
      current.ctx.lineWidth = 1.5;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, pkgHeaderHeight);

      current.ctx.font = pkgOrderFont;
      current.ctx.fillStyle = PDF_PALETTE.accent;
      current.ctx.fillText(pkg.orderLabel, MARGIN_X + 18, y + 35);

      current.ctx.font = pkgNameFont;
      current.ctx.fillStyle = PDF_PALETTE.text;
      pkgNameLines.forEach((line, lineIdx) => {
        current.ctx.fillText(line, MARGIN_X + 68, y + 35 + lineIdx * 32);
      });

      const pillX = PDF_A4_WIDTH_PX - MARGIN_X - 18 - countBoxWidth;
      const pillY = y + 10;
      current.ctx.fillStyle = PDF_PALETTE.bg;
      current.ctx.fillRect(pillX, pillY, countBoxWidth, 34);
      current.ctx.strokeStyle = PDF_PALETTE.accent;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(pillX, pillY, countBoxWidth, 34);
      current.ctx.font = pkgCountFont;
      current.ctx.fillStyle = PDF_PALETTE.accent;
      current.ctx.fillText(pkg.dishCountLabel, pillX + 14, pillY + 24);

      y += pkgHeaderHeight;

      if (pkg.dishNames.length === 0) {
        const emptyRowHeight = 46;
        if (y + emptyRowHeight > MAX_CONTENT_Y) {
          current = appendPage();
          y = drawContinuationHeader(current.ctx, content);
          y = drawPackageContinuationBar(
            current.ctx,
            y,
            pkg.orderLabel,
            pkg.name,
            measureWithFont(pkgContFont),
          );
        }
        current.ctx.fillStyle = PDF_PALETTE.bg;
        current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, emptyRowHeight);
        current.ctx.strokeStyle = PDF_PALETTE.border;
        current.ctx.lineWidth = 1;
        current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, emptyRowHeight);
        current.ctx.font = pkgDishFont;
        current.ctx.fillStyle = PDF_PALETTE.muted;
        current.ctx.fillText('មិនទាន់មានមុខម្ហូបក្នុងកញ្ចប់នេះ', MARGIN_X + 36, y + 30);
        y += emptyRowHeight;
      } else {
        pkg.dishNames.forEach((dishName, dishIndex) => {
          const lineText = `${toKhmerDigits(dishIndex + 1)}. ${dishName}`;
          const wrappedDish = wrapTextLines(
            lineText,
            CONTENT_WIDTH - 64,
            measureWithFont(pkgDishFont),
          );
          const dishLines = wrappedDish.length > 0 ? wrappedDish : [lineText];
          const rowHeight = Math.max(44, dishLines.length * 29 + 16);

          if (y + rowHeight > MAX_CONTENT_Y) {
            current = appendPage();
            y = drawContinuationHeader(current.ctx, content);
            y = drawPackageContinuationBar(
              current.ctx,
              y,
              pkg.orderLabel,
              pkg.name,
              measureWithFont(pkgContFont),
            );
          }

          current.ctx.fillStyle = dishIndex % 2 === 1 ? PDF_PALETTE.surface : PDF_PALETTE.bg;
          current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
          current.ctx.strokeStyle = PDF_PALETTE.border;
          current.ctx.lineWidth = 1;
          current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

          current.ctx.font = pkgDishFont;
          current.ctx.fillStyle = PDF_PALETTE.text;
          dishLines.forEach((line, lineIdx) => {
            current.ctx.fillText(line, MARGIN_X + 36, y + 29 + lineIdx * 29);
          });

          y += rowHeight;
        });
      }

      y += 22;
    }

    if (content.dishRows.length > 0) {
      y += 22;
    }
  }

  if (content.dishRows.length > 0) {
    if (y + 132 > MAX_CONTENT_Y) {
      current = appendPage();
      y = drawContinuationHeader(current.ctx, content);
    }

    current.ctx.font = `700 24px ${PDF_FONT_FAMILY}`;
    current.ctx.fillStyle = PDF_PALETTE.text;
    current.ctx.fillText(
      content.packageRows.length > 0 ? 'មុខម្ហូបរើសបន្ថែម' : 'បញ្ជីមុខម្ហូបដែលបានរើស',
      MARGIN_X,
      y,
    );
    y += 16;
    y = drawDishTableHeader(current.ctx, y);

    const nameFont = `600 21px ${PDF_FONT_FAMILY}`;
    const catFont = `400 18px ${PDF_FONT_FAMILY}`;
    const orderFont = `600 20px ${PDF_FONT_FAMILY}`;
    const nameColWidth = 636;
    const catColWidth = 286;

    content.dishRows.forEach((dish, index) => {
      const nameLines = wrapTextLines(dish.name, nameColWidth, measureWithFont(nameFont));
      const catLines = dish.categoryName
        ? wrapTextLines(dish.categoryName, catColWidth, measureWithFont(catFont))
        : [];
      const textHeight = Math.max(nameLines.length * 32, catLines.length * 28, 32);
      const rowHeight = textHeight + 22;

      if (y + rowHeight > MAX_CONTENT_Y) {
        current = appendPage();
        y = drawContinuationHeader(current.ctx, content);
        y = drawDishTableHeader(current.ctx, y);
      }

      current.ctx.fillStyle = index % 2 === 1 ? PDF_PALETTE.surface : PDF_PALETTE.bg;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
      current.ctx.strokeStyle = PDF_PALETTE.border;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

      current.ctx.font = orderFont;
      current.ctx.fillStyle = PDF_PALETTE.accent;
      current.ctx.fillText(dish.orderLabel, MARGIN_X + 18, y + 34);

      current.ctx.font = nameFont;
      current.ctx.fillStyle = PDF_PALETTE.text;
      nameLines.forEach((line, lineIdx) => {
        current.ctx.fillText(line, MARGIN_X + 94, y + 34 + lineIdx * 32);
      });

      if (catLines.length > 0) {
        current.ctx.font = catFont;
        current.ctx.fillStyle = PDF_PALETTE.muted;
        catLines.forEach((line, lineIdx) => {
          current.ctx.fillText(line, MARGIN_X + 756, y + 34 + lineIdx * 28);
        });
      }

      y += rowHeight;
    });
  }

  y += 24;
  const disclaimerFont = `600 19px ${PDF_FONT_FAMILY}`;
  const disclaimerLines = wrapTextLines(
    content.disclaimer,
    CONTENT_WIDTH - 40,
    measureWithFont(disclaimerFont),
  );
  const disclaimerHeight = Math.max(68, disclaimerLines.length * 30 + 30);
  if (y + disclaimerHeight > MAX_CONTENT_Y) {
    current = appendPage();
    y = drawContinuationHeader(current.ctx, content);
  }
  current.ctx.fillStyle = PDF_PALETTE.surface;
  current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, disclaimerHeight);
  current.ctx.strokeStyle = PDF_PALETTE.border;
  current.ctx.lineWidth = 1.5;
  current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, disclaimerHeight);
  current.ctx.font = disclaimerFont;
  current.ctx.fillStyle = PDF_PALETTE.muted;
  disclaimerLines.forEach((line, lineIdx) => {
    current.ctx.fillText(line, MARGIN_X + 20, y + 40 + lineIdx * 30);
  });

  const totalPages = pages.length;
  pages.forEach((page, pageIndex) => {
    drawPdfFooterStrip(page.ctx, {
      shopName: content.shopName,
      pageNumber: pageIndex + 1,
      totalPages,
      marginX: MARGIN_X,
    });
  });

  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: content.title,
    subject: content.shopName,
    creator: content.shopName,
  });

  pages.forEach((page, index) => {
    if (index > 0) {
      pdf.addPage('a4', 'portrait');
    }
    const imageDataUrl = page.canvas.toDataURL('image/png');
    pdf.addImage(imageDataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  return pdf.output('blob');
}
