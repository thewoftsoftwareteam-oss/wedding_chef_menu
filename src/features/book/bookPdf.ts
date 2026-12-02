import type { Dish } from '../../types/menu';
import { resolvePublicAssetUrl } from '../../utils/assetUrl';
import { toKhmerDigits } from '../../utils/khmer';
import { formatTelegramDisplayLabel } from '../../utils/telegram';
import {
  createA4PageCanvas,
  createTextMeasurer,
  drawImageCover,
  drawPdfFooterStrip,
  drawRoundedRect,
  ensurePdfFontsLoaded,
  PDF_A4_WIDTH_PX,
  PDF_FONT_FAMILY,
  PDF_PALETTE,
  PDF_QUALITY_CONFIG,
  type PdfQuality,
  resetA4PageCanvas,
  traceRoundedRectPath,
  wrapTextLines,
} from '../../utils/pdfCanvas';
import type {
  BookBackCoverPage,
  BookCoverPage,
  BookPackagesPage,
  BookTocPage,
  DigitalBookModel,
} from './bookModel';
import {
  type BookCategoryFlowPage,
  buildDigitalBookPdfLayout,
  type CategoryFlowSection,
  DISH_ROW_GAP,
  DISH_ROW_HEIGHT,
  SECTION_HEADER_BOX_HEIGHT,
  SECTION_HEADER_HEIGHT,
} from './bookPdfLayout';

export const BOOK_PDF_FILENAME = 'សៀវភៅមុខម្ហូប.pdf';

const IMAGE_PRELOAD_CONCURRENCY = 6;
const IMAGE_LOAD_TIMEOUT_MS = 15_000;
const MARGIN_X = 72;
const CONTENT_WIDTH = PDF_A4_WIDTH_PX - MARGIN_X * 2;
const INNER_FOOTER_Y = 1710;
const COVER_FOOTER_Y = 1698;
const COVER_BAR_HEIGHT = 24;
const FOOTER_FONT = `600 19px ${PDF_FONT_FAMILY}`;

export type BookPdfPhase = 'preparing' | 'images' | 'rendering' | 'assembling';

export type BookPdfProgress = {
  phase: BookPdfPhase;
  completed: number;
  total: number;
  percent: number;
  currentPage?: number;
  totalPages: number;
  message: string;
};

export type GenerateDigitalBookPdfOptions = {
  baseUrl?: string;
  quality?: PdfQuality;
  onProgress?: (progress: BookPdfProgress) => void;
};

function yieldToBrowserFrame(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function resolveBookImagePath(
  item: { image: string; image960?: string },
  quality: PdfQuality = 'standard',
): string {
  if (quality === 'print') {
    const highResPath = item.image960?.trim();
    if (highResPath) {
      return highResPath;
    }
  }
  return item.image.trim();
}

export function collectUniqueBookImageUrls(
  bookModel: DigitalBookModel,
  baseUrl?: string,
  quality: PdfQuality = 'standard',
): { urls: string[]; fallbackUrl: string } {
  const unique = new Set<string>();
  const rawFallback = bookModel.shopInfo.fallbackImage.trim();
  const fallbackUrl = rawFallback ? resolvePublicAssetUrl(rawFallback, baseUrl) : '';
  if (fallbackUrl) {
    unique.add(fallbackUrl);
  }

  for (const page of bookModel.pages) {
    if (page.kind === 'packages') {
      for (const pkg of page.packages) {
        const rawPath = resolveBookImagePath(pkg, quality);
        if (rawPath) {
          unique.add(resolvePublicAssetUrl(rawPath, baseUrl));
        }
      }
    } else if (page.kind === 'category') {
      for (const dish of page.dishes) {
        const rawPath = resolveBookImagePath(dish, quality);
        if (rawPath) {
          unique.add(resolvePublicAssetUrl(rawPath, baseUrl));
        }
      }
    }
  }

  return { urls: Array.from(unique), fallbackUrl };
}

function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined' || !url) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.decoding = 'async';
    let settled = false;

    const finish = (result: HTMLImageElement | null) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timeoutId);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };

    const timeoutId = setTimeout(() => finish(null), IMAGE_LOAD_TIMEOUT_MS);

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => finish(img),
          () => finish(null),
        );
      } else {
        finish(img);
      }
    };

    img.onerror = () => finish(null);
    img.src = url;
  });
}

async function preloadImagesInBatches(
  urls: readonly string[],
  concurrency: number,
  onItemComplete: (completed: number, total: number) => void,
): Promise<Map<string, HTMLImageElement | null>> {
  const loaded = new Map<string, HTMLImageElement | null>();
  const total = urls.length;
  if (total === 0) {
    return loaded;
  }

  const workerCount = Math.max(1, Math.min(concurrency, total));
  let nextIndex = 0;
  let completedCount = 0;

  async function runWorker(): Promise<void> {
    while (nextIndex < total) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      const url = urls[currentIndex];
      const img = await loadImageElement(url);
      loaded.set(url, img);
      completedCount += 1;
      onItemComplete(completedCount, total);
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return loaded;
}

function drawCatalogImageOrFallback(
  ctx: CanvasRenderingContext2D,
  rawPath: string,
  loadedImages: ReadonlyMap<string, HTMLImageElement | null>,
  fallbackUrl: string,
  baseUrl: string | undefined,
  rect: { x: number; y: number; width: number; height: number; radius: number },
  secondaryPath?: string,
): void {
  const trimmed = rawPath.trim();
  const resolvedUrl = trimmed ? resolvePublicAssetUrl(trimmed, baseUrl) : '';
  const trimmedSecondary = secondaryPath?.trim() ?? '';
  const resolvedSecondaryUrl =
    trimmedSecondary && trimmedSecondary !== trimmed
      ? resolvePublicAssetUrl(trimmedSecondary, baseUrl)
      : '';
  const primaryImg =
    (resolvedUrl ? (loadedImages.get(resolvedUrl) ?? null) : null) ??
    (resolvedSecondaryUrl ? (loadedImages.get(resolvedSecondaryUrl) ?? null) : null);
  const fallbackImg = fallbackUrl ? (loadedImages.get(fallbackUrl) ?? null) : null;

  drawRoundedRect(ctx, rect.x, rect.y, rect.width, rect.height, rect.radius, {
    fillStyle: PDF_PALETTE.subtle,
  });

  let drawn = false;
  if (primaryImg) {
    try {
      drawn = drawImageCover(ctx, primaryImg, rect.x, rect.y, rect.width, rect.height, {
        radius: rect.radius,
      });
    } catch {
      drawn = false;
    }
  }

  if (!drawn && fallbackImg) {
    try {
      drawn = drawImageCover(ctx, fallbackImg, rect.x, rect.y, rect.width, rect.height, {
        radius: rect.radius,
      });
    } catch {
      drawn = false;
    }
  }

  if (!drawn) {
    drawRoundedRect(ctx, rect.x, rect.y, rect.width, rect.height, rect.radius, {
      fillStyle: PDF_PALETTE.subtle,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 1.5,
    });
    const badgeW = Math.min(180, Math.max(80, rect.width - 32));
    const badgeH = 44;
    const badgeX = rect.x + (rect.width - badgeW) / 2;
    const badgeY = rect.y + (rect.height - badgeH) / 2;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.borderStrong,
      lineWidth: 1,
    });
    ctx.font = `600 18px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.muted;
    ctx.textAlign = 'center';
    ctx.fillText('គ្មានរូបភាព', rect.x + rect.width / 2, badgeY + 28);
    ctx.textAlign = 'left';
    return;
  }

  drawRoundedRect(ctx, rect.x, rect.y, rect.width, rect.height, rect.radius, {
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });
}

function drawInnerPageHeader(
  ctx: CanvasRenderingContext2D,
  shopName: string,
): number {
  resetA4PageCanvas(ctx, {
    backgroundColor: PDF_PALETTE.bg,
    topBarHeight: 14,
    topBarColor: PDF_PALETTE.accent,
  });

  ctx.font = `600 22px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.textAlign = 'left';
  ctx.fillText(shopName, MARGIN_X, 57);

  const rightLabel = 'សៀវភៅមុខម្ហូប';
  ctx.fillStyle = PDF_PALETTE.muted;
  const rightWidth = ctx.measureText(rightLabel).width;
  ctx.fillText(rightLabel, PDF_A4_WIDTH_PX - MARGIN_X - rightWidth, 57);

  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, 76);
  ctx.lineTo(PDF_A4_WIDTH_PX - MARGIN_X, 76);
  ctx.stroke();

  return 128;
}

function drawCenteredWrappedBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  font: string,
  color: string,
  lineHeight: number,
): number {
  const lines = wrapTextLines(text, maxWidth, createTextMeasurer(ctx, font));
  const safeLines = lines.length > 0 ? lines : [text.trim()];
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  safeLines.forEach((line, index) => {
    ctx.fillText(line, centerX, startY + index * lineHeight);
  });
  ctx.textAlign = 'left';
  return startY + safeLines.length * lineHeight;
}

function drawCoverPage(
  ctx: CanvasRenderingContext2D,
  page: BookCoverPage,
  loadedImages: ReadonlyMap<string, HTMLImageElement | null>,
  fallbackUrl: string,
  baseUrl: string | undefined,
): void {
  resetA4PageCanvas(ctx, {
    backgroundColor: PDF_PALETTE.surface,
    topBarHeight: COVER_BAR_HEIGHT,
    topBarColor: PDF_PALETTE.accent,
  });

  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillRect(0, 1754 - COVER_BAR_HEIGHT, PDF_A4_WIDTH_PX, COVER_BAR_HEIGHT);

  drawRoundedRect(ctx, MARGIN_X, 66, CONTENT_WIDTH, 1574, 24, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 2.5,
  });
  drawRoundedRect(ctx, MARGIN_X + 18, 84, CONTENT_WIDTH - 36, 1538, 16, {
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });

  const centerX = PDF_A4_WIDTH_PX / 2;
  const shopNameFont = `700 30px ${PDF_FONT_FAMILY}`;
  const shopNameLines = wrapTextLines(
    page.shopInfo.shopName,
    840,
    createTextMeasurer(ctx, shopNameFont),
  );
  const safeShopLines = shopNameLines.length > 0 ? shopNameLines : [page.shopInfo.shopName];

  ctx.font = shopNameFont;
  const widestShopLine = Math.max(...safeShopLines.map((line) => ctx.measureText(line).width), 160);
  const pillW = Math.min(920, Math.ceil(widestShopLine) + 68);
  const pillH = Math.max(60, safeShopLines.length * 42 + 24);
  const pillX = centerX - pillW / 2;
  const pillY = 144;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, Math.min(30, pillH / 2), {
    fillStyle: PDF_PALETTE.accentTint,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 1.5,
  });
  ctx.font = shopNameFont;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.textAlign = 'center';
  safeShopLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, pillY + 43 + idx * 42);
  });
  ctx.textAlign = 'left';

  let y = pillY + pillH + 34;
  drawRoundedRect(ctx, centerX - 96, y, 192, 6, 3, {
    fillStyle: PDF_PALETTE.accent,
  });

  y += 102;
  y = drawCenteredWrappedBlock(
    ctx,
    'សៀវភៅមុខម្ហូប',
    centerX,
    y,
    920,
    `700 68px ${PDF_FONT_FAMILY}`,
    PDF_PALETTE.text,
    88,
  );

  y += 8;
  y = drawCenteredWrappedBlock(
    ctx,
    page.shopInfo.menuTitle,
    centerX,
    y,
    920,
    `700 38px ${PDF_FONT_FAMILY}`,
    PDF_PALETTE.accent,
    52,
  );

  y += 8;
  y = drawCenteredWrappedBlock(
    ctx,
    page.shopInfo.tagline,
    centerX,
    y,
    900,
    `400 26px ${PDF_FONT_FAMILY}`,
    PDF_PALETTE.muted,
    38,
  );

  const emblemW = 280;
  const emblemH = 210;
  const emblemX = centerX - emblemW / 2;
  const emblemY = y + 24;
  drawCatalogImageOrFallback(
    ctx,
    page.shopInfo.fallbackImage,
    loadedImages,
    fallbackUrl,
    baseUrl,
    { x: emblemX, y: emblemY, width: emblemW, height: emblemH, radius: 20 },
  );

  y = emblemY + emblemH + 40;

  const stats: Array<{ numberText: string; labelText: string }> = [];
  if (page.packageCount > 0) {
    stats.push({ numberText: toKhmerDigits(page.packageCount), labelText: 'ឈុតម្ហូបរោងការ' });
  }
  stats.push({ numberText: toKhmerDigits(page.dishCount), labelText: 'មុខម្ហូប' });
  stats.push({ numberText: toKhmerDigits(page.categoryCount), labelText: 'ប្រភេទម្ហូប' });

  const statGap = 24;
  const statW = 280;
  const statH = 140;
  const totalStatsW = stats.length * statW + (stats.length - 1) * statGap;
  let statX = centerX - totalStatsW / 2;

  for (const stat of stats) {
    drawRoundedRect(ctx, statX, y, statW, statH, 16, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 2,
    });
    drawRoundedRect(ctx, statX, y, statW, 8, 4, {
      fillStyle: PDF_PALETTE.accent,
    });
    ctx.textAlign = 'center';
    ctx.font = `700 44px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.fillText(stat.numberText, statX + statW / 2, y + 64);

    ctx.font = `600 22px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.text;
    ctx.fillText(stat.labelText, statX + statW / 2, y + 110);
    ctx.textAlign = 'left';

    statX += statW + statGap;
  }

  y += statH + 60;
  y = drawCenteredWrappedBlock(
    ctx,
    `អ្នកទទួលបន្ទុក៖ ${page.shopInfo.ownerName}`,
    centerX,
    y,
    900,
    `700 30px ${PDF_FONT_FAMILY}`,
    PDF_PALETTE.text,
    44,
  );

  const telegramLabel = formatTelegramDisplayLabel(page.shopInfo.telegramUsername);
  if (telegramLabel) {
    y += 4;
    y = drawCenteredWrappedBlock(
      ctx,
      `Telegram: ${telegramLabel}`,
      centerX,
      y,
      900,
      `600 24px ${PDF_FONT_FAMILY}`,
      PDF_PALETTE.accent,
      36,
    );
  }

  if (page.shopInfo.phones.length > 0) {
    y += 6;
    drawCenteredWrappedBlock(
      ctx,
      page.shopInfo.phones.join('  •  '),
      centerX,
      y,
      900,
      `400 22px ${PDF_FONT_FAMILY}`,
      PDF_PALETTE.muted,
      34,
    );
  }

  const noteW = CONTENT_WIDTH - 128;
  const noteX = MARGIN_X + 64;
  const noteFont = `400 19px ${PDF_FONT_FAMILY}`;
  const noteText =
    'សៀវភៅមុខម្ហូបសម្រាប់ភ្ញៀវពិគ្រោះ និងជ្រើសរើសជាមួយចុងភៅ • គ្មានការបង្ហាញតម្លៃ';
  const noteLines = wrapTextLines(noteText, noteW - 48, createTextMeasurer(ctx, noteFont));
  const noteH = Math.max(66, noteLines.length * 28 + 30);
  const noteY = 1608 - noteH;

  drawRoundedRect(ctx, noteX, noteY, noteW, noteH, 14, {
    fillStyle: PDF_PALETTE.surface,
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });
  ctx.font = noteFont;
  ctx.fillStyle = PDF_PALETTE.muted;
  ctx.textAlign = 'center';
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, noteY + 40 + idx * 28);
  });
  ctx.textAlign = 'left';

  drawPdfFooterStrip(ctx, {
    shopName: page.shopInfo.shopName,
    pageNumber: page.pageNumber,
    totalPages: page.totalPages,
    marginX: MARGIN_X,
    footerY: COVER_FOOTER_Y,
    ruleGap: 28,
    font: FOOTER_FONT,
  });
}

function drawTocPage(ctx: CanvasRenderingContext2D, page: BookTocPage, shopName: string): void {
  let y = drawInnerPageHeader(ctx, shopName);

  ctx.font = `700 38px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.text;
  ctx.fillText('មាតិកាសៀវភៅមុខម្ហូប', MARGIN_X, y);

  y += 38;
  const statsParts = [
    `សរុប ${toKhmerDigits(page.totalPages)} ទំព័រ`,
    ...(page.packageCount > 0 ? [`${toKhmerDigits(page.packageCount)} ឈុត`] : []),
    `${toKhmerDigits(page.dishCount)} មុខម្ហូប`,
    `${toKhmerDigits(page.categoryCount)} ប្រភេទ`,
  ];
  ctx.font = `400 20px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.muted;
  ctx.fillText(statsParts.join(' • '), MARGIN_X, y);

  y += 24;
  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PDF_A4_WIDTH_PX - MARGIN_X, y);
  ctx.stroke();

  const listTop = y + 26;
  const listBottom = 1644;
  const availableHeight = listBottom - listTop;
  const entryCount = Math.max(1, page.entries.length);
  const gap = entryCount > 13 ? 8 : 14;
  const rowHeight = Math.max(44, Math.min(98, Math.floor((availableHeight - (entryCount - 1) * gap) / entryCount)));
  const titleFontSize = rowHeight < 62 ? 22 : rowHeight < 78 || entryCount > 13 ? 25 : 28;
  const pillFontSize = rowHeight < 62 ? 18 : rowHeight < 78 || entryCount > 13 ? 20 : 22;
  const titleFont = `700 ${titleFontSize}px ${PDF_FONT_FAMILY}`;
  const countFont = `600 ${pillFontSize}px ${PDF_FONT_FAMILY}`;
  const pageFont = `700 ${pillFontSize}px ${PDF_FONT_FAMILY}`;
  const pillBaselineOffset = Math.round(pillFontSize * 0.34);

  page.entries.forEach((entry, index) => {
    const rowY = listTop + index * (rowHeight + gap);
    drawRoundedRect(ctx, MARGIN_X, rowY, CONTENT_WIDTH, rowHeight, 14, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 1.5,
    });

    const badgeH = Math.min(46, rowHeight - 14);
    const badgeW = 50;
    const badgeX = MARGIN_X + 18;
    const badgeY = rowY + (rowHeight - badgeH) / 2;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 10, {
      fillStyle: PDF_PALETTE.accentTint,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 1,
    });
    ctx.font = `700 ${pillFontSize}px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.fillText(
      toKhmerDigits(index + 1),
      badgeX + badgeW / 2,
      badgeY + badgeH / 2 + pillBaselineOffset,
    );
    ctx.textAlign = 'left';

    const pagePillLabel = `ទំព័រ ${toKhmerDigits(entry.pageNumber)}`;
    ctx.font = pageFont;
    const pagePillTextW = ctx.measureText(pagePillLabel).width;
    const pagePillW = Math.ceil(pagePillTextW) + 36;
    const pagePillH = Math.min(46, rowHeight - 14);
    const pagePillX = MARGIN_X + CONTENT_WIDTH - 18 - pagePillW;
    const pagePillY = rowY + (rowHeight - pagePillH) / 2;

    drawRoundedRect(ctx, pagePillX, pagePillY, pagePillW, pagePillH, pagePillH / 2, {
      fillStyle: PDF_PALETTE.accentTint,
      strokeStyle: PDF_PALETTE.accent,
      lineWidth: 1.5,
    });
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.fillText(
      pagePillLabel,
      pagePillX + 18,
      pagePillY + pagePillH / 2 + pillBaselineOffset,
    );

    let rightTrailX = pagePillX;
    if (entry.itemCount !== undefined) {
      const countLabel = `${toKhmerDigits(entry.itemCount)} ${
        entry.kind === 'packages' ? 'ឈុត' : 'មុខ'
      }`;
      ctx.font = countFont;
      ctx.fillStyle = PDF_PALETTE.muted;
      const countWidth = ctx.measureText(countLabel).width;
      rightTrailX = pagePillX - 18 - countWidth;
      ctx.fillText(countLabel, rightTrailX, rowY + rowHeight / 2 + pillBaselineOffset);
    }

    const titleX = badgeX + badgeW + 20;
    const maxTitleW = Math.max(160, rightTrailX - titleX - 24);
    ctx.font = titleFont;
    ctx.fillStyle = PDF_PALETTE.text;
    const titleLines = wrapTextLines(entry.title, maxTitleW, createTextMeasurer(ctx, titleFont));
    const displayTitle = titleLines[0] ?? entry.title;
    const titleBaselineY = rowY + rowHeight / 2 + Math.round(titleFontSize * 0.34);
    ctx.fillText(displayTitle, titleX, titleBaselineY);

    const titleWidth = ctx.measureText(displayTitle).width;
    const leaderStart = titleX + titleWidth + 16;
    const leaderEnd = rightTrailX - 16;
    if (leaderEnd - leaderStart > 28) {
      ctx.save();
      ctx.strokeStyle = PDF_PALETTE.borderStrong;
      ctx.lineWidth = 2;
      if (typeof ctx.setLineDash === 'function') {
        ctx.setLineDash([3, 8]);
      }
      ctx.beginPath();
      ctx.moveTo(leaderStart, titleBaselineY - 5);
      ctx.lineTo(leaderEnd, titleBaselineY - 5);
      ctx.stroke();
      ctx.restore();
    }
  });

  drawPdfFooterStrip(ctx, {
    shopName,
    pageNumber: page.pageNumber,
    totalPages: page.totalPages,
    marginX: MARGIN_X,
    footerY: INNER_FOOTER_Y,
    font: FOOTER_FONT,
  });
}

function measurePackageDishColumnHeight(
  items: readonly (readonly string[])[],
  lineH: number,
  itemGap: number,
): number {
  if (items.length === 0) {
    return 0;
  }
  const totalLines = items.reduce((sum, lines) => sum + lines.length, 0);
  return (totalLines - 1) * lineH + (items.length - 1) * itemGap + 14;
}

function drawPackageDishColumn(
  ctx: CanvasRenderingContext2D,
  items: readonly (readonly string[])[],
  colX: number,
  startY: number,
  lineH: number,
  itemGap: number,
  maxBottomY: number,
): void {
  let itemY = startY;
  for (const dishLines of items) {
    const lastBaselineY = itemY + (dishLines.length - 1) * lineH;
    if (lastBaselineY + 10 > maxBottomY) {
      break;
    }
    dishLines.forEach((line, lineIdx) => {
      ctx.fillText(line, colX, itemY + lineIdx * lineH);
    });
    itemY += dishLines.length * lineH + itemGap;
  }
}

function drawPackagesPage(
  ctx: CanvasRenderingContext2D,
  page: BookPackagesPage,
  shopName: string,
  loadedImages: ReadonlyMap<string, HTMLImageElement | null>,
  fallbackUrl: string,
  baseUrl: string | undefined,
  quality: PdfQuality = 'standard',
): void {
  let y = drawInnerPageHeader(ctx, shopName);

  const headingTitle =
    page.subPageIndex > 1 ? 'ឈុតម្ហូបអាពាហ៍ពិពាហ៍ (ត)' : 'ឈុតម្ហូបអាពាហ៍ពិពាហ៍';
  ctx.font = `700 38px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.text;
  ctx.fillText(headingTitle, MARGIN_X, y);

  const badgeText = `${toKhmerDigits(page.totalPackageCount)} ឈុត`;
  ctx.font = `700 20px ${PDF_FONT_FAMILY}`;
  const badgeW = Math.ceil(ctx.measureText(badgeText).width) + 36;
  const badgeX = MARGIN_X + CONTENT_WIDTH - badgeW;
  drawRoundedRect(ctx, badgeX, y - 34, badgeW, 44, 22, {
    fillStyle: PDF_PALETTE.accentTint,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 1.5,
  });
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText(badgeText, badgeX + 18, y - 5);

  y += 38;
  ctx.font = `400 20px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.muted;
  ctx.fillText(
    `ទំព័រ ${toKhmerDigits(page.subPageIndex)} / ${toKhmerDigits(page.subPageTotal)}`,
    MARGIN_X,
    y,
  );

  y += 24;
  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(MARGIN_X, y);
  ctx.lineTo(PDF_A4_WIDTH_PX - MARGIN_X, y);
  ctx.stroke();

  const bodyTop = y + 26;
  const bodyBottom = 1646;
  const cardGap = 28;
  const cardCount = Math.max(1, page.packages.length);
  const maxCardHeight = Math.floor((bodyBottom - bodyTop - (cardCount - 1) * cardGap) / cardCount);

  let cardY = bodyTop;
  for (const pkg of page.packages) {
    const pad = 24;
    const photoW = 336;
    const photoH = 252;
    const colGap = 28;
    const rightColW = CONTENT_WIDTH - pad * 2 - photoW - colGap;

    const countLabel = `${toKhmerDigits(pkg.dishNames.length)} មុខ`;
    const countFont = `700 20px ${PDF_FONT_FAMILY}`;
    const pillH = 38;
    const countPillW = Math.ceil(createTextMeasurer(ctx, countFont)(countLabel)) + 32;

    const titleFont = `700 32px ${PDF_FONT_FAMILY}`;
    const titleLineH = 42;
    const titleStartOffset = pad + 32;
    const titleLines = wrapTextLines(
      pkg.name,
      rightColW - countPillW - 16,
      createTextMeasurer(ctx, titleFont),
    );
    const safeTitleLines = titleLines.length > 0 ? titleLines : [pkg.name];

    const descFont = `400 22px ${PDF_FONT_FAMILY}`;
    const descLineH = 30;
    const descLines = pkg.description
      ? wrapTextLines(pkg.description, rightColW, createTextMeasurer(ctx, descFont))
      : [];
    const descStartOffset = titleStartOffset + safeTitleLines.length * titleLineH + 4;
    const headerBottomOffset =
      descLines.length > 0
        ? descStartOffset + (descLines.length - 1) * descLineH + 12
        : Math.max(pad + pillH, titleStartOffset + (safeTitleLines.length - 1) * titleLineH + 12);

    const primaryDishFontSize = 24;
    const primaryDishLineH = 34;
    const primaryDishItemGap = 8;
    const primaryDishFont = `600 ${primaryDishFontSize}px ${PDF_FONT_FAMILY}`;
    const wrappedDishesRight = pkg.dishNames.map((dishName, idx) => {
      const text = `${toKhmerDigits(idx + 1)}. ${dishName}`;
      const lines = wrapTextLines(text, rightColW - 12, createTextMeasurer(ctx, primaryDishFont));
      return lines.length > 0 ? lines : [text];
    });

    const rightDividerOffset = headerBottomOffset + 14;
    const rightDishesStartOffset = rightDividerOffset + 34;
    const dishesRightHeight = measurePackageDishColumnHeight(
      wrappedDishesRight,
      primaryDishLineH,
      primaryDishItemGap,
    );
    const neededRightHeight =
      wrappedDishesRight.length > 0
        ? rightDishesStartOffset + dishesRightHeight + pad
        : headerBottomOffset + pad;

    const useFullWidthDishes =
      pkg.dishNames.length > 0 &&
      neededRightHeight > Math.min(maxCardHeight, photoH + pad * 2 + 40);

    let cardHeight: number;
    let activeDishFont = primaryDishFont;
    let activeDishLineH = primaryDishLineH;
    let activeDishItemGap = primaryDishItemGap;
    let twoColDishes: {
      left: string[][];
      right: string[][];
      dividerOffset: number;
      dishesStartOffset: number;
    } | null = null;

    if (!useFullWidthDishes) {
      cardHeight = Math.min(maxCardHeight, Math.max(photoH + pad * 2, neededRightHeight));
    } else {
      const topBlockH = Math.max(pad + photoH, headerBottomOffset);
      const dividerOffset = topBlockH + 18;
      const fullColW = (CONTENT_WIDTH - pad * 2 - 28) / 2;
      const dishFontCandidates = [
        { size: primaryDishFontSize, lineH: primaryDishLineH, itemGap: primaryDishItemGap },
        { size: 21, lineH: 29, itemGap: 6 },
        { size: 18, lineH: 25, itemGap: 5 },
        { size: 16, lineH: 22, itemGap: 4 },
      ];

      let chosenNeededHeight = maxCardHeight;
      for (const candidate of dishFontCandidates) {
        const candidateFont = `600 ${candidate.size}px ${PDF_FONT_FAMILY}`;
        const wrappedFull = pkg.dishNames.map((dishName, idx) => {
          const text = `${toKhmerDigits(idx + 1)}. ${dishName}`;
          const lines = wrapTextLines(text, fullColW, createTextMeasurer(ctx, candidateFont));
          return lines.length > 0 ? lines : [text];
        });
        const splitIndex = Math.ceil(wrappedFull.length / 2);
        const left = wrappedFull.slice(0, splitIndex);
        const right = wrappedFull.slice(splitIndex);
        const dishesStartOffset = dividerOffset + Math.max(32, 14 + candidate.size);
        const leftH = measurePackageDishColumnHeight(left, candidate.lineH, candidate.itemGap);
        const rightH = measurePackageDishColumnHeight(right, candidate.lineH, candidate.itemGap);
        const candidateCardHeight = dishesStartOffset + Math.max(leftH, rightH) + pad;

        activeDishFont = candidateFont;
        activeDishLineH = candidate.lineH;
        activeDishItemGap = candidate.itemGap;
        twoColDishes = { left, right, dividerOffset, dishesStartOffset };
        chosenNeededHeight = candidateCardHeight;

        if (candidateCardHeight <= maxCardHeight) {
          break;
        }
      }

      cardHeight = Math.min(maxCardHeight, chosenNeededHeight);
    }

    drawRoundedRect(ctx, MARGIN_X, cardY, CONTENT_WIDTH, cardHeight, 18, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 2,
    });

    drawCatalogImageOrFallback(
      ctx,
      resolveBookImagePath(pkg, quality),
      loadedImages,
      fallbackUrl,
      baseUrl,
      {
        x: MARGIN_X + pad,
        y: cardY + pad,
        width: photoW,
        height: photoH,
        radius: 14,
      },
      pkg.image,
    );

    const rightX = MARGIN_X + pad + photoW + colGap;

    const pillX = MARGIN_X + CONTENT_WIDTH - pad - countPillW;
    const pillY = cardY + pad;
    drawRoundedRect(ctx, pillX, pillY, countPillW, pillH, pillH / 2, {
      fillStyle: PDF_PALETTE.accentTint,
      strokeStyle: PDF_PALETTE.accent,
      lineWidth: 1,
    });
    ctx.font = countFont;
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.fillText(countLabel, pillX + 16, pillY + 26);

    ctx.font = titleFont;
    ctx.fillStyle = PDF_PALETTE.text;
    safeTitleLines.forEach((line, idx) => {
      ctx.fillText(line, rightX, cardY + titleStartOffset + idx * titleLineH);
    });

    if (descLines.length > 0) {
      ctx.font = descFont;
      ctx.fillStyle = PDF_PALETTE.muted;
      descLines.forEach((line, idx) => {
        ctx.fillText(line, rightX, cardY + descStartOffset + idx * descLineH);
      });
    }

    if (!twoColDishes) {
      const dividerY = cardY + rightDividerOffset;
      ctx.strokeStyle = PDF_PALETTE.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rightX, dividerY);
      ctx.lineTo(MARGIN_X + CONTENT_WIDTH - pad, dividerY);
      ctx.stroke();

      ctx.font = activeDishFont;
      ctx.fillStyle = PDF_PALETTE.text;
      drawPackageDishColumn(
        ctx,
        wrappedDishesRight,
        rightX,
        cardY + rightDishesStartOffset,
        activeDishLineH,
        activeDishItemGap,
        cardY + cardHeight - 6,
      );
    } else {
      const dividerY = cardY + twoColDishes.dividerOffset;
      ctx.strokeStyle = PDF_PALETTE.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(MARGIN_X + pad, dividerY);
      ctx.lineTo(MARGIN_X + CONTENT_WIDTH - pad, dividerY);
      ctx.stroke();

      const fullColW = (CONTENT_WIDTH - pad * 2 - 28) / 2;
      const colPositions = [MARGIN_X + pad, MARGIN_X + pad + fullColW + 28];
      const columns = [twoColDishes.left, twoColDishes.right];

      ctx.font = activeDishFont;
      ctx.fillStyle = PDF_PALETTE.text;
      columns.forEach((colItems, colIndex) => {
        drawPackageDishColumn(
          ctx,
          colItems,
          colPositions[colIndex],
          cardY + twoColDishes.dishesStartOffset,
          activeDishLineH,
          activeDishItemGap,
          cardY + cardHeight - 6,
        );
      });
    }

    cardY += cardHeight + cardGap;
  }

  drawPdfFooterStrip(ctx, {
    shopName,
    pageNumber: page.pageNumber,
    totalPages: page.totalPages,
    marginX: MARGIN_X,
    footerY: INNER_FOOTER_Y,
    font: FOOTER_FONT,
  });
}

function drawCategorySectionBanner(
  ctx: CanvasRenderingContext2D,
  section: CategoryFlowSection,
): void {
  const bannerY = section.y;
  const radius = 14;

  drawRoundedRect(ctx, MARGIN_X, bannerY, CONTENT_WIDTH, SECTION_HEADER_BOX_HEIGHT, radius, {
    fillStyle: PDF_PALETTE.surface,
  });

  ctx.save();
  traceRoundedRectPath(ctx, MARGIN_X, bannerY, CONTENT_WIDTH, SECTION_HEADER_BOX_HEIGHT, radius);
  ctx.clip();
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillRect(MARGIN_X, bannerY, 6, SECTION_HEADER_BOX_HEIGHT);
  ctx.restore();

  drawRoundedRect(ctx, MARGIN_X, bannerY, CONTENT_WIDTH, SECTION_HEADER_BOX_HEIGHT, radius, {
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });

  const badgeText = `${toKhmerDigits(section.categoryDishTotal)} មុខ`;
  ctx.font = `700 20px ${PDF_FONT_FAMILY}`;
  const badgeW = Math.ceil(ctx.measureText(badgeText).width) + 36;
  const badgeH = 40;
  const badgeX = MARGIN_X + CONTENT_WIDTH - 18 - badgeW;
  const badgeY = bannerY + (SECTION_HEADER_BOX_HEIGHT - badgeH) / 2;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2, {
    fillStyle: PDF_PALETTE.accentTint,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 1.5,
  });
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText(badgeText, badgeX + 18, badgeY + 27);

  const headingText = section.isContinuation ? `${section.category.name} (ត)` : section.category.name;
  const titleX = MARGIN_X + 24;
  const maxTitleW = Math.max(160, badgeX - titleX - 18);

  let titleFontSize = 32;
  let titleFont = `700 ${titleFontSize}px ${PDF_FONT_FAMILY}`;
  let titleLines = wrapTextLines(headingText, maxTitleW, createTextMeasurer(ctx, titleFont));

  if (titleLines.length > 1) {
    titleFontSize = 28;
    titleFont = `700 ${titleFontSize}px ${PDF_FONT_FAMILY}`;
    titleLines = wrapTextLines(headingText, maxTitleW, createTextMeasurer(ctx, titleFont));
  }
  if (titleLines.length > 1) {
    titleFontSize = 24;
    titleFont = `700 ${titleFontSize}px ${PDF_FONT_FAMILY}`;
    titleLines = wrapTextLines(headingText, maxTitleW, createTextMeasurer(ctx, titleFont));
  }

  const safeTitleLines = titleLines.length > 0 ? titleLines : [headingText];
  ctx.font = titleFont;
  ctx.fillStyle = PDF_PALETTE.text;
  if (safeTitleLines.length === 1) {
    const baselineY = bannerY + (titleFontSize >= 30 ? 45 : titleFontSize >= 26 ? 44 : 42);
    ctx.fillText(safeTitleLines[0], titleX, baselineY);
  } else {
    safeTitleLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, titleX, bannerY + 28 + idx * 26);
    });
  }
}

function drawCategoryDishCard(
  ctx: CanvasRenderingContext2D,
  dish: Dish,
  orderNumber: number,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  loadedImages: ReadonlyMap<string, HTMLImageElement | null>,
  fallbackUrl: string,
  baseUrl: string | undefined,
  quality: PdfQuality = 'standard',
): void {
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 18, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 2,
  });

  const pad = 14;
  const photoW = cardW - pad * 2;
  const photoH = 274;
  drawCatalogImageOrFallback(
    ctx,
    resolveBookImagePath(dish, quality),
    loadedImages,
    fallbackUrl,
    baseUrl,
    {
      x: cardX + pad,
      y: cardY + pad,
      width: photoW,
      height: photoH,
      radius: 12,
    },
    dish.image,
  );

  const orderPrefix = `${toKhmerDigits(orderNumber)}.`;
  const fullLabel = `${orderPrefix} ${dish.name}`;
  const textX = cardX + 18;
  const textW = cardW - 36;
  const maxTextBottom = cardY + cardH - 16;

  let nameFontSize = 30;
  let nameLineHeight = 40;
  let textStartY = cardY + 326;
  let nameFont = `700 ${nameFontSize}px ${PDF_FONT_FAMILY}`;
  let wrappedName = wrapTextLines(fullLabel, textW, createTextMeasurer(ctx, nameFont));

  if (wrappedName.length > 2 || (wrappedName.length === 2 && Boolean(dish.description))) {
    nameFontSize = 27;
    nameLineHeight = 35;
    textStartY = cardY + 324;
    nameFont = `700 ${nameFontSize}px ${PDF_FONT_FAMILY}`;
    wrappedName = wrapTextLines(fullLabel, textW, createTextMeasurer(ctx, nameFont));
  }
  if (wrappedName.length > 3 || (wrappedName.length === 3 && Boolean(dish.description))) {
    nameFontSize = 24;
    nameLineHeight = 31;
    textStartY = cardY + 322;
    nameFont = `700 ${nameFontSize}px ${PDF_FONT_FAMILY}`;
    wrappedName = wrapTextLines(fullLabel, textW, createTextMeasurer(ctx, nameFont));
  }
  if (wrappedName.length > 3) {
    nameFontSize = 21;
    nameLineHeight = 26;
    textStartY = cardY + 320;
    nameFont = `700 ${nameFontSize}px ${PDF_FONT_FAMILY}`;
    wrappedName = wrapTextLines(fullLabel, textW, createTextMeasurer(ctx, nameFont));
  }

  const safeLines = wrappedName.length > 0 ? wrappedName : [fullLabel];
  ctx.font = nameFont;
  safeLines.forEach((line, lineIdx) => {
    const lineY = textStartY + lineIdx * nameLineHeight;
    if (lineY > maxTextBottom) {
      return;
    }
    if (lineIdx === 0 && line.startsWith(orderPrefix)) {
      ctx.fillStyle = PDF_PALETTE.accent;
      ctx.fillText(orderPrefix, textX, lineY);
      const prefixWidth = ctx.measureText(orderPrefix).width;
      ctx.fillStyle = PDF_PALETTE.text;
      ctx.fillText(line.slice(orderPrefix.length), textX + prefixWidth, lineY);
    } else {
      ctx.fillStyle = PDF_PALETTE.text;
      ctx.fillText(line, textX, lineY);
    }
  });

  const afterNameY = textStartY + safeLines.length * nameLineHeight;
  if (dish.description && afterNameY <= maxTextBottom - 6) {
    const descFont = `400 18px ${PDF_FONT_FAMILY}`;
    const descLineHeight = 24;
    const descLines = wrapTextLines(dish.description, textW, createTextMeasurer(ctx, descFont));
    ctx.font = descFont;
    ctx.fillStyle = PDF_PALETTE.muted;
    descLines.forEach((line, idx) => {
      const lineY = afterNameY + idx * descLineHeight;
      if (lineY <= maxTextBottom) {
        ctx.fillText(line, textX, lineY);
      }
    });
  }
}

function drawCategoryFlowPage(
  ctx: CanvasRenderingContext2D,
  page: BookCategoryFlowPage,
  shopName: string,
  loadedImages: ReadonlyMap<string, HTMLImageElement | null>,
  fallbackUrl: string,
  baseUrl: string | undefined,
  quality: PdfQuality = 'standard',
): void {
  drawInnerPageHeader(ctx, shopName);

  const colGap = 28;
  const cardW = (CONTENT_WIDTH - colGap) / 2;

  for (const section of page.sections) {
    drawCategorySectionBanner(ctx, section);

    const gridTop = section.y + SECTION_HEADER_HEIGHT;
    let dishOffset = 0;

    section.rows.forEach((row, rowIndex) => {
      const cardY = gridTop + rowIndex * (DISH_ROW_HEIGHT + DISH_ROW_GAP);
      row.forEach((dish, colIndex) => {
        const cardX = MARGIN_X + colIndex * (cardW + colGap);
        const orderNumber = section.startDishIndex + dishOffset + 1;
        dishOffset += 1;
        drawCategoryDishCard(
          ctx,
          dish,
          orderNumber,
          cardX,
          cardY,
          cardW,
          DISH_ROW_HEIGHT,
          loadedImages,
          fallbackUrl,
          baseUrl,
          quality,
        );
      });
    });
  }

  drawPdfFooterStrip(ctx, {
    shopName,
    pageNumber: page.pageNumber,
    totalPages: page.totalPages,
    marginX: MARGIN_X,
    footerY: INNER_FOOTER_Y,
    font: FOOTER_FONT,
  });
}

function drawBackCoverPage(ctx: CanvasRenderingContext2D, page: BookBackCoverPage): void {
  resetA4PageCanvas(ctx, {
    backgroundColor: PDF_PALETTE.surface,
    topBarHeight: COVER_BAR_HEIGHT,
    topBarColor: PDF_PALETTE.accent,
  });

  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillRect(0, 1754 - COVER_BAR_HEIGHT, PDF_A4_WIDTH_PX, COVER_BAR_HEIGHT);

  const { shopInfo } = page;
  const telegramLabel = formatTelegramDisplayLabel(shopInfo.telegramUsername);

  // Header panel
  let y = 68;
  const headerH = 196;
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, headerH, 20, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 2,
  });
  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, 10, 5, {
    fillStyle: PDF_PALETTE.accent,
  });

  ctx.font = `700 28px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText(shopInfo.shopName, MARGIN_X + 36, y + 58);

  ctx.font = `700 38px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.text;
  ctx.fillText('ព័ត៌មានទំនាក់ទំនង និងសេវាកម្ម', MARGIN_X + 36, y + 114);

  ctx.font = `600 26px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.muted;
  ctx.fillText(`អ្នកទទួលបន្ទុក៖ ${shopInfo.ownerName}`, MARGIN_X + 36, y + 162);

  y += headerH + 26;

  // Panel 1: Phones & Telegram
  const phoneRows = Math.ceil(shopInfo.phones.length / 2);
  const telegramRowH = telegramLabel ? 76 : 0;
  const phonesPanelH = Math.max(140, 88 + phoneRows * 68 + telegramRowH + 16);

  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, phonesPanelH, 18, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });
  ctx.font = `700 24px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText('លេខទូរស័ព្ទ និង Telegram', MARGIN_X + 32, y + 48);

  const phoneColW = (CONTENT_WIDTH - 64 - 20) / 2;
  shopInfo.phones.forEach((phone, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const chipX = MARGIN_X + 32 + col * (phoneColW + 20);
    const chipY = y + 74 + row * 68;
    drawRoundedRect(ctx, chipX, chipY, phoneColW, 54, 12, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 1.5,
    });
    ctx.font = `700 22px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.text;
    ctx.fillText(phone, chipX + 20, chipY + 35);
  });

  if (telegramLabel) {
    const tgLabel = `Telegram: ${telegramLabel}`;
    ctx.font = `700 22px ${PDF_FONT_FAMILY}`;
    const tgW = Math.min(CONTENT_WIDTH - 64, Math.ceil(ctx.measureText(tgLabel).width) + 52);
    const tgY = y + 74 + phoneRows * 68 + 8;
    drawRoundedRect(ctx, MARGIN_X + 32, tgY, tgW, 52, 26, {
      fillStyle: PDF_PALETTE.accentTint,
      strokeStyle: PDF_PALETTE.accent,
      lineWidth: 1.5,
    });
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.fillText(tgLabel, MARGIN_X + 58, tgY + 34);
  }

  y += phonesPanelH + 24;

  // Panel 2: Addresses
  const bodyFont = `400 21px ${PDF_FONT_FAMILY}`;
  const innerTextW = CONTENT_WIDTH - 88;
  const wrappedAddresses = shopInfo.addresses.map((address, idx) => {
    const lineText = `អាសយដ្ឋានទី${toKhmerDigits(idx + 1)}៖ ${address}`;
    const lines = wrapTextLines(lineText, innerTextW, createTextMeasurer(ctx, bodyFont));
    return lines.length > 0 ? lines : [lineText];
  });
  const addressesContentH = wrappedAddresses.reduce((sum, lines) => sum + lines.length * 32 + 12, 0);
  const addressPanelH = Math.max(120, 88 + addressesContentH + 14);

  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, addressPanelH, 18, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });
  ctx.font = `700 24px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText('អាសយដ្ឋាន', MARGIN_X + 32, y + 48);

  let curY = y + 88;
  ctx.font = bodyFont;
  ctx.fillStyle = PDF_PALETTE.text;
  wrappedAddresses.forEach((lines) => {
    lines.forEach((line, lineIdx) => {
      ctx.fillText(line, MARGIN_X + 32, curY + lineIdx * 32);
    });
    curY += lines.length * 32 + 12;
  });

  y += addressPanelH + 24;

  // Panel 3: Service Notes
  const wrappedNotes = shopInfo.serviceNotes.map((note) => {
    const lines = wrapTextLines(note, innerTextW - 28, createTextMeasurer(ctx, bodyFont));
    return lines.length > 0 ? lines : [note];
  });
  const notesContentH = wrappedNotes.reduce((sum, lines) => sum + lines.length * 32 + 12, 0);
  const notesPanelH = Math.max(130, 88 + notesContentH + 14);

  drawRoundedRect(ctx, MARGIN_X, y, CONTENT_WIDTH, notesPanelH, 18, {
    fillStyle: PDF_PALETTE.bg,
    strokeStyle: PDF_PALETTE.border,
    lineWidth: 1.5,
  });
  ctx.font = `700 24px ${PDF_FONT_FAMILY}`;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.fillText('សេវាកម្ម និងការកុម្ម៉ង់', MARGIN_X + 32, y + 48);

  curY = y + 88;
  wrappedNotes.forEach((lines) => {
    ctx.font = `700 22px ${PDF_FONT_FAMILY}`;
    ctx.fillStyle = PDF_PALETTE.accent;
    ctx.fillText('•', MARGIN_X + 32, curY);

    ctx.font = bodyFont;
    ctx.fillStyle = PDF_PALETTE.text;
    lines.forEach((line, lineIdx) => {
      ctx.fillText(line, MARGIN_X + 58, curY + lineIdx * 32);
    });
    curY += lines.length * 32 + 12;
  });

  // Catalog Note Panel
  const catalogNoteFont = `600 19px ${PDF_FONT_FAMILY}`;
  const catalogNote =
    'សៀវភៅមុខម្ហូបនេះសម្រាប់ពិគ្រោះជម្រើសម្ហូបជាមួយចុងភៅប៉ុណ្ណោះ មិនមែនជាវិក្កយបត្រ ឬឯកសារទូទាត់ទេ។';
  const catalogNoteLines = wrapTextLines(
    catalogNote,
    CONTENT_WIDTH - 64,
    createTextMeasurer(ctx, catalogNoteFont),
  );
  const catalogNoteH = Math.max(76, catalogNoteLines.length * 29 + 34);
  const catalogNoteY = Math.max(y + notesPanelH + 24, 1638 - catalogNoteH);

  drawRoundedRect(ctx, MARGIN_X, catalogNoteY, CONTENT_WIDTH, catalogNoteH, 16, {
    fillStyle: PDF_PALETTE.accentTint,
    strokeStyle: PDF_PALETTE.accent,
    lineWidth: 1.5,
  });
  ctx.font = catalogNoteFont;
  ctx.fillStyle = PDF_PALETTE.accent;
  ctx.textAlign = 'center';
  catalogNoteLines.forEach((line, idx) => {
    ctx.fillText(line, PDF_A4_WIDTH_PX / 2, catalogNoteY + 42 + idx * 29);
  });
  ctx.textAlign = 'left';

  drawPdfFooterStrip(ctx, {
    shopName: shopInfo.shopName,
    pageNumber: page.pageNumber,
    totalPages: page.totalPages,
    marginX: MARGIN_X,
    footerY: COVER_FOOTER_Y,
    ruleGap: 28,
    font: FOOTER_FONT,
  });
}

export async function generateDigitalBookPdfBlob(
  bookModel: DigitalBookModel,
  options: GenerateDigitalBookPdfOptions = {},
): Promise<Blob> {
  const layout = buildDigitalBookPdfLayout(bookModel);
  const totalPages = layout.pages.length;
  if (totalPages === 0) {
    throw new Error('Cannot generate PDF for an empty book model');
  }

  let highestPercent = 0;
  const emitProgress = (progress: BookPdfProgress) => {
    const clampedPercent = Math.min(100, Math.max(highestPercent, Math.round(progress.percent)));
    highestPercent = clampedPercent;
    options.onProgress?.({
      ...progress,
      percent: clampedPercent,
    });
  };

  emitProgress({
    phase: 'preparing',
    completed: 0,
    total: 1,
    percent: 2,
    totalPages,
    message: 'កំពុងរៀបចំសៀវភៅមុខម្ហូប...',
  });

  await ensurePdfFontsLoaded();

  const quality: PdfQuality = options.quality === 'print' ? 'print' : 'standard';
  const { scale, jpegQuality } = PDF_QUALITY_CONFIG[quality];
  const baseUrl = options.baseUrl ?? import.meta.env.BASE_URL;
  const { urls, fallbackUrl } = collectUniqueBookImageUrls(bookModel, baseUrl, quality);

  emitProgress({
    phase: 'images',
    completed: 0,
    total: urls.length,
    percent: 5,
    totalPages,
    message:
      urls.length > 0
        ? `កំពុងផ្ទុករូបភាព (${toKhmerDigits(0)} / ${toKhmerDigits(urls.length)})...`
        : 'កំពុងរៀបចំទំព័រ...',
  });

  const loadedImages = await preloadImagesInBatches(
    urls,
    IMAGE_PRELOAD_CONCURRENCY,
    (completed, total) => {
      const ratio = total > 0 ? completed / total : 1;
      emitProgress({
        phase: 'images',
        completed,
        total,
        percent: 5 + ratio * 30,
        totalPages,
        message: `កំពុងផ្ទុករូបភាព (${toKhmerDigits(completed)} / ${toKhmerDigits(total)})...`,
      });
    },
  );

  // Reuse ONE offscreen A4 canvas across every page to keep GPU/memory overhead flat.
  const { canvas, ctx } = createA4PageCanvas({ topBarHeight: 0, scale });
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: 'សៀវភៅមុខម្ហូប',
    subject: layout.shopInfo.menuTitle,
    creator: layout.shopInfo.shopName,
  });

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
    const page = layout.pages[pageIndex];

    switch (page.kind) {
      case 'cover':
        drawCoverPage(ctx, page, loadedImages, fallbackUrl, baseUrl);
        break;
      case 'toc':
        drawTocPage(ctx, page, layout.shopInfo.shopName);
        break;
      case 'packages':
        drawPackagesPage(
          ctx,
          page,
          layout.shopInfo.shopName,
          loadedImages,
          fallbackUrl,
          baseUrl,
          quality,
        );
        break;
      case 'category-flow':
        drawCategoryFlowPage(
          ctx,
          page,
          layout.shopInfo.shopName,
          loadedImages,
          fallbackUrl,
          baseUrl,
          quality,
        );
        break;
      case 'back-cover':
        drawBackCoverPage(ctx, page);
        break;
    }

    if (pageIndex > 0) {
      pdf.addPage('a4', 'portrait');
    }

    const imageDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
    pdf.addImage(imageDataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');

    const completedPages = pageIndex + 1;
    emitProgress({
      phase: 'rendering',
      completed: completedPages,
      total: totalPages,
      percent: 35 + (completedPages / totalPages) * 57,
      currentPage: page.pageNumber,
      totalPages,
      message: `កំពុងរៀបចំទំព័រទី ${toKhmerDigits(page.pageNumber)} / ${toKhmerDigits(totalPages)}...`,
    });

    await yieldToBrowserFrame();
  }

  emitProgress({
    phase: 'assembling',
    completed: totalPages,
    total: totalPages,
    percent: 96,
    totalPages,
    message: 'កំពុងបង្កើតឯកសារ PDF...',
  });

  const blob = pdf.output('blob');

  emitProgress({
    phase: 'assembling',
    completed: totalPages,
    total: totalPages,
    percent: 100,
    totalPages,
    message: 'បានបង្កើតសៀវភៅ PDF រួចរាល់។',
  });

  return blob;
}
