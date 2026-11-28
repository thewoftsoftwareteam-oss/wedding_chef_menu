import type { ShopInfo } from '../../types/menu';
import { toKhmerDigits } from '../../utils/khmer';
import { formatSelectionCountLabel } from '../basket/basketLogic';
import type { HandoffSummary } from './handoffSummary';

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

const A4_WIDTH_PX = 1240;
const A4_HEIGHT_PX = 1754;
const MARGIN_X = 88;
const CONTENT_WIDTH = A4_WIDTH_PX - MARGIN_X * 2;
const MARGIN_TOP = 84;
const FOOTER_RESERVE = 88;
const MAX_CONTENT_Y = A4_HEIGHT_PX - FOOTER_RESERVE;
const FONT_FAMILY = "'Kantumruy Pro', 'Noto Sans Khmer', sans-serif";

const COLOR_BG = '#ffffff';
const COLOR_SURFACE = '#faf8f5';
const COLOR_BORDER = '#e5ded5';
const COLOR_ACCENT = '#9a3412';
const COLOR_ACCENT_TINT = '#fff7ed';
const COLOR_TEXT = '#1c1917';
const COLOR_MUTED = '#57534e';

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

export function segmentGraphemes(text: string): string[] {
  if (!text) {
    return [];
  }
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: 'grapheme' | 'word' },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (typeof SegmenterCtor === 'function') {
    const segmenter = new SegmenterCtor('km', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }

  return Array.from(text);
}

function segmentWords(text: string): string[] {
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: 'grapheme' | 'word' },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (typeof SegmenterCtor === 'function') {
    const segmenter = new SegmenterCtor('km', { granularity: 'word' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }

  return text.split(/(\s+)/).filter((part) => part.length > 0);
}

export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (sample: string) => number,
): string[] {
  const normalized = text.trim();
  if (!normalized) {
    return [];
  }

  const lines: string[] = [];
  for (const paragraph of normalized.split(/\r?\n/)) {
    const trimmedParagraph = paragraph.trim();
    if (!trimmedParagraph) {
      lines.push('');
      continue;
    }

    const tokens = segmentWords(trimmedParagraph);
    let currentLine = '';

    for (const token of tokens) {
      const candidate = currentLine ? `${currentLine}${token}` : token.trimStart();
      if (!candidate) {
        continue;
      }

      if (measureWidth(candidate) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine.trim()) {
        lines.push(currentLine.trimEnd());
        currentLine = '';
      }

      const trimmedToken = token.trimStart();
      if (!trimmedToken) {
        continue;
      }

      if (measureWidth(trimmedToken) <= maxWidth) {
        currentLine = trimmedToken;
        continue;
      }

      // Break oversized unspaced tokens only on Khmer grapheme boundaries to preserve subscripts.
      for (const grapheme of segmentGraphemes(trimmedToken)) {
        const nextGraphemeLine = `${currentLine}${grapheme}`;
        if (currentLine && measureWidth(nextGraphemeLine) > maxWidth) {
          lines.push(currentLine);
          currentLine = grapheme;
        } else {
          currentLine = nextGraphemeLine;
        }
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trimEnd());
    }
  }

  return lines;
}

async function ensurePdfFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    return;
  }
  try {
    await Promise.all([
      document.fonts.load(`400 22px ${FONT_FAMILY}`),
      document.fonts.load(`600 24px ${FONT_FAMILY}`),
      document.fonts.load(`700 44px ${FONT_FAMILY}`),
    ]);
  } catch {
    // FontFaceSet.load can reject in non-browser environments; system fallbacks still render.
  }
  try {
    await document.fonts.ready;
  } catch {
    // Ignore if Document.fonts.ready is unavailable.
  }
}

function createPageCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH_PX;
  canvas.height = A4_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }

  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);
  ctx.fillStyle = COLOR_ACCENT;
  ctx.fillRect(0, 0, A4_WIDTH_PX, 12);
  ctx.textBaseline = 'alphabetic';

  return { canvas, ctx };
}

function drawContinuationHeader(
  ctx: CanvasRenderingContext2D,
  content: PdfDocumentContent,
): number {
  ctx.font = `600 22px ${FONT_FAMILY}`;
  ctx.fillStyle = COLOR_ACCENT;
  ctx.fillText(`${content.title} — ${content.shopName}`, MARGIN_X, MARGIN_TOP + 6);

  ctx.strokeStyle = COLOR_BORDER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, MARGIN_TOP + 26);
  ctx.lineTo(A4_WIDTH_PX - MARGIN_X, MARGIN_TOP + 26);
  ctx.stroke();

  return MARGIN_TOP + 64;
}

function drawDishTableHeader(ctx: CanvasRenderingContext2D, y: number): number {
  ctx.fillStyle = COLOR_ACCENT_TINT;
  ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, 48);
  ctx.strokeStyle = COLOR_BORDER;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, 48);

  ctx.font = `700 20px ${FONT_FAMILY}`;
  ctx.fillStyle = COLOR_ACCENT;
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
  const titleFont = `700 19px ${FONT_FAMILY}`;
  const lines = wrapTextLines(`${orderLabel} ${name} (ត)`, CONTENT_WIDTH - 40, measureWidth);
  const displayLines = lines.length > 0 ? lines : [`${orderLabel} ${name} (ត)`];
  const barHeight = Math.max(44, displayLines.length * 28 + 16);

  ctx.fillStyle = COLOR_ACCENT_TINT;
  ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, barHeight);
  ctx.strokeStyle = COLOR_BORDER;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, barHeight);

  ctx.font = titleFont;
  ctx.fillStyle = COLOR_ACCENT;
  displayLines.forEach((line, idx) => {
    ctx.fillText(line, MARGIN_X + 20, y + 29 + idx * 28);
  });

  return y + barHeight;
}

export async function generateMenuSummaryPdfBlob(
  summary: HandoffSummary,
  shopInfo: ShopInfo,
): Promise<Blob> {
  if (summary.dishes.length === 0 && summary.packages.length === 0) {
    throw new Error('Cannot generate PDF for an empty selection');
  }

  await ensurePdfFontsLoaded();
  const content = buildPdfDocumentContent(summary, shopInfo);

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];
  let current = createPageCanvas();
  pages.push(current);

  const measureWithFont = (font: string) => (sample: string) => {
    current.ctx.font = font;
    return current.ctx.measureText(sample).width;
  };

  let y = MARGIN_TOP + 28;
  current.ctx.font = `700 44px ${FONT_FAMILY}`;
  current.ctx.fillStyle = COLOR_TEXT;
  current.ctx.fillText(content.title, MARGIN_X, y);

  current.ctx.font = `600 20px ${FONT_FAMILY}`;
  const badgeText = content.headerBadgeLabel;
  const badgeWidth = current.ctx.measureText(badgeText).width + 36;
  const badgeX = A4_WIDTH_PX - MARGIN_X - badgeWidth;
  current.ctx.fillStyle = COLOR_ACCENT_TINT;
  current.ctx.fillRect(badgeX, y - 34, badgeWidth, 44);
  current.ctx.strokeStyle = COLOR_ACCENT;
  current.ctx.lineWidth = 1.5;
  current.ctx.strokeRect(badgeX, y - 34, badgeWidth, 44);
  current.ctx.fillStyle = COLOR_ACCENT;
  current.ctx.fillText(badgeText, badgeX + 18, y - 5);

  y += 42;
  current.ctx.font = `600 24px ${FONT_FAMILY}`;
  current.ctx.fillStyle = COLOR_ACCENT;
  for (const line of wrapTextLines(content.shopName, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 34;
  }

  current.ctx.font = `400 20px ${FONT_FAMILY}`;
  current.ctx.fillStyle = COLOR_MUTED;
  for (const line of wrapTextLines(content.ownerLine, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 30;
  }
  for (const line of wrapTextLines(content.phonesLine, CONTENT_WIDTH, measureWithFont(current.ctx.font))) {
    current.ctx.fillText(line, MARGIN_X, y);
    y += 30;
  }

  y += 8;
  current.ctx.strokeStyle = COLOR_BORDER;
  current.ctx.lineWidth = 2;
  current.ctx.beginPath();
  current.ctx.moveTo(MARGIN_X, y);
  current.ctx.lineTo(A4_WIDTH_PX - MARGIN_X, y);
  current.ctx.stroke();
  y += 32;

  if (content.inquiryRows.length > 0) {
    current.ctx.font = `700 22px ${FONT_FAMILY}`;
    current.ctx.fillStyle = COLOR_TEXT;
    current.ctx.fillText('ព័ត៌មានភ្ញៀវ និងកម្មវិធី', MARGIN_X, y);
    y += 18;

    const labelWidth = 210;
    const valueWidth = CONTENT_WIDTH - labelWidth - 48;
    const valueFont = `400 20px ${FONT_FAMILY}`;
    const labelFont = `600 20px ${FONT_FAMILY}`;

    for (const row of content.inquiryRows) {
      const wrappedValues = wrapTextLines(row.value, valueWidth, measureWithFont(valueFont));
      const rowLines = wrappedValues.length > 0 ? wrappedValues : [row.value];
      const rowHeight = Math.max(40, rowLines.length * 30 + 16);

      if (y + rowHeight > MAX_CONTENT_Y) {
        current = createPageCanvas();
        pages.push(current);
        y = drawContinuationHeader(current.ctx, content);
      }

      current.ctx.fillStyle = COLOR_SURFACE;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
      current.ctx.strokeStyle = COLOR_BORDER;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

      current.ctx.font = labelFont;
      current.ctx.fillStyle = COLOR_MUTED;
      current.ctx.fillText(`${row.label}៖`, MARGIN_X + 18, y + 30);

      current.ctx.font = valueFont;
      current.ctx.fillStyle = COLOR_TEXT;
      rowLines.forEach((line, lineIndex) => {
        current.ctx.fillText(line, MARGIN_X + 24 + labelWidth, y + 30 + lineIndex * 30);
      });

      y += rowHeight;
    }

    y += 40;
  }

  if (content.packageRows.length > 0) {
    if (y + 120 > MAX_CONTENT_Y) {
      current = createPageCanvas();
      pages.push(current);
      y = drawContinuationHeader(current.ctx, content);
    }

    current.ctx.font = `700 24px ${FONT_FAMILY}`;
    current.ctx.fillStyle = COLOR_TEXT;
    current.ctx.fillText('ឈុតម្ហូបរោងការដែលបានរើស', MARGIN_X, y);
    y += 18;

    const pkgOrderFont = `700 21px ${FONT_FAMILY}`;
    const pkgNameFont = `700 21px ${FONT_FAMILY}`;
    const pkgCountFont = `700 18px ${FONT_FAMILY}`;
    const pkgDishFont = `400 19px ${FONT_FAMILY}`;
    const pkgContFont = `700 19px ${FONT_FAMILY}`;

    for (const pkg of content.packageRows) {
      const countBoxWidth = Math.ceil(measureWithFont(pkgCountFont)(pkg.dishCountLabel)) + 28;
      const pkgNameColWidth = CONTENT_WIDTH - 80 - countBoxWidth - 36;
      const wrappedNames = wrapTextLines(pkg.name, pkgNameColWidth, measureWithFont(pkgNameFont));
      const pkgNameLines = wrappedNames.length > 0 ? wrappedNames : [pkg.name];
      const pkgHeaderHeight = Math.max(54, pkgNameLines.length * 32 + 22);

      if (y + pkgHeaderHeight + 48 > MAX_CONTENT_Y) {
        current = createPageCanvas();
        pages.push(current);
        y = drawContinuationHeader(current.ctx, content);
      }

      current.ctx.fillStyle = COLOR_ACCENT_TINT;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, pkgHeaderHeight);
      current.ctx.strokeStyle = COLOR_BORDER;
      current.ctx.lineWidth = 1.5;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, pkgHeaderHeight);

      current.ctx.font = pkgOrderFont;
      current.ctx.fillStyle = COLOR_ACCENT;
      current.ctx.fillText(pkg.orderLabel, MARGIN_X + 18, y + 35);

      current.ctx.font = pkgNameFont;
      current.ctx.fillStyle = COLOR_TEXT;
      pkgNameLines.forEach((line, lineIdx) => {
        current.ctx.fillText(line, MARGIN_X + 68, y + 35 + lineIdx * 32);
      });

      const pillX = A4_WIDTH_PX - MARGIN_X - 18 - countBoxWidth;
      const pillY = y + 10;
      current.ctx.fillStyle = COLOR_BG;
      current.ctx.fillRect(pillX, pillY, countBoxWidth, 34);
      current.ctx.strokeStyle = COLOR_ACCENT;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(pillX, pillY, countBoxWidth, 34);
      current.ctx.font = pkgCountFont;
      current.ctx.fillStyle = COLOR_ACCENT;
      current.ctx.fillText(pkg.dishCountLabel, pillX + 14, pillY + 24);

      y += pkgHeaderHeight;

      if (pkg.dishNames.length === 0) {
        const emptyRowHeight = 46;
        if (y + emptyRowHeight > MAX_CONTENT_Y) {
          current = createPageCanvas();
          pages.push(current);
          y = drawContinuationHeader(current.ctx, content);
          y = drawPackageContinuationBar(
            current.ctx,
            y,
            pkg.orderLabel,
            pkg.name,
            measureWithFont(pkgContFont),
          );
        }
        current.ctx.fillStyle = COLOR_BG;
        current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, emptyRowHeight);
        current.ctx.strokeStyle = COLOR_BORDER;
        current.ctx.lineWidth = 1;
        current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, emptyRowHeight);
        current.ctx.font = pkgDishFont;
        current.ctx.fillStyle = COLOR_MUTED;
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
            current = createPageCanvas();
            pages.push(current);
            y = drawContinuationHeader(current.ctx, content);
            y = drawPackageContinuationBar(
              current.ctx,
              y,
              pkg.orderLabel,
              pkg.name,
              measureWithFont(pkgContFont),
            );
          }

          current.ctx.fillStyle = dishIndex % 2 === 1 ? COLOR_SURFACE : COLOR_BG;
          current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
          current.ctx.strokeStyle = COLOR_BORDER;
          current.ctx.lineWidth = 1;
          current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

          current.ctx.font = pkgDishFont;
          current.ctx.fillStyle = COLOR_TEXT;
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
      current = createPageCanvas();
      pages.push(current);
      y = drawContinuationHeader(current.ctx, content);
    }

    current.ctx.font = `700 24px ${FONT_FAMILY}`;
    current.ctx.fillStyle = COLOR_TEXT;
    current.ctx.fillText(
      content.packageRows.length > 0 ? 'មុខម្ហូបរើសបន្ថែម' : 'បញ្ជីមុខម្ហូបដែលបានរើស',
      MARGIN_X,
      y,
    );
    y += 16;
    y = drawDishTableHeader(current.ctx, y);

    const nameFont = `600 21px ${FONT_FAMILY}`;
    const catFont = `400 18px ${FONT_FAMILY}`;
    const orderFont = `600 20px ${FONT_FAMILY}`;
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
        current = createPageCanvas();
        pages.push(current);
        y = drawContinuationHeader(current.ctx, content);
        y = drawDishTableHeader(current.ctx, y);
      }

      current.ctx.fillStyle = index % 2 === 1 ? COLOR_SURFACE : COLOR_BG;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);
      current.ctx.strokeStyle = COLOR_BORDER;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, rowHeight);

      current.ctx.font = orderFont;
      current.ctx.fillStyle = COLOR_ACCENT;
      current.ctx.fillText(dish.orderLabel, MARGIN_X + 18, y + 34);

      current.ctx.font = nameFont;
      current.ctx.fillStyle = COLOR_TEXT;
      nameLines.forEach((line, lineIdx) => {
        current.ctx.fillText(line, MARGIN_X + 94, y + 34 + lineIdx * 32);
      });

      if (catLines.length > 0) {
        current.ctx.font = catFont;
        current.ctx.fillStyle = COLOR_MUTED;
        catLines.forEach((line, lineIdx) => {
          current.ctx.fillText(line, MARGIN_X + 756, y + 34 + lineIdx * 28);
        });
      }

      y += rowHeight;
    });
  }

  y += 24;
  const disclaimerFont = `600 19px ${FONT_FAMILY}`;
  const disclaimerLines = wrapTextLines(
    content.disclaimer,
    CONTENT_WIDTH - 40,
    measureWithFont(disclaimerFont),
  );
  const disclaimerHeight = Math.max(68, disclaimerLines.length * 30 + 30);
  if (y + disclaimerHeight > MAX_CONTENT_Y) {
    current = createPageCanvas();
    pages.push(current);
    y = drawContinuationHeader(current.ctx, content);
  }
  current.ctx.fillStyle = COLOR_SURFACE;
  current.ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, disclaimerHeight);
  current.ctx.strokeStyle = COLOR_BORDER;
  current.ctx.lineWidth = 1.5;
  current.ctx.strokeRect(MARGIN_X, y, CONTENT_WIDTH, disclaimerHeight);
  current.ctx.font = disclaimerFont;
  current.ctx.fillStyle = COLOR_MUTED;
  disclaimerLines.forEach((line, lineIdx) => {
    current.ctx.fillText(line, MARGIN_X + 20, y + 40 + lineIdx * 30);
  });

  const totalPages = pages.length;
  pages.forEach((page, pageIndex) => {
    const footerY = A4_HEIGHT_PX - 44;
    page.ctx.strokeStyle = COLOR_BORDER;
    page.ctx.lineWidth = 1.5;
    page.ctx.beginPath();
    page.ctx.moveTo(MARGIN_X, footerY - 30);
    page.ctx.lineTo(A4_WIDTH_PX - MARGIN_X, footerY - 30);
    page.ctx.stroke();

    page.ctx.font = `400 17px ${FONT_FAMILY}`;
    page.ctx.fillStyle = COLOR_MUTED;
    page.ctx.fillText(content.shopName, MARGIN_X, footerY);

    const pageLabel = `ទំព័រ ${toKhmerDigits(pageIndex + 1)} / ${toKhmerDigits(totalPages)}`;
    const pageLabelWidth = page.ctx.measureText(pageLabel).width;
    page.ctx.fillText(pageLabel, A4_WIDTH_PX - MARGIN_X - pageLabelWidth, footerY);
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
