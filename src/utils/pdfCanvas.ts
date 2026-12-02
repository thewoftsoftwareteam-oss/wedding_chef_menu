import { toKhmerDigits } from './khmer';

export const PDF_A4_WIDTH_PX = 1240;
export const PDF_A4_HEIGHT_PX = 1754;
export const PDF_FONT_FAMILY = "'Kantumruy Pro', 'Noto Sans Khmer', sans-serif";

export type PdfQuality = 'standard' | 'print';

export type PdfQualitySettings = {
  scale: number;
  dpi: number;
  jpegQuality: number;
};

export const PDF_QUALITY_CONFIG: Record<PdfQuality, PdfQualitySettings> = {
  standard: { scale: 1, dpi: 150, jpegQuality: 0.85 },
  print: { scale: 2, dpi: 300, jpegQuality: 0.92 },
};

export const PDF_PALETTE = {
  bg: '#ffffff',
  surface: '#faf8f5',
  subtle: '#f3efe9',
  border: '#e5ded5',
  borderStrong: '#d4cabf',
  accent: '#9a3412',
  accentActive: '#62220d',
  accentTint: '#fff7ed',
  text: '#1c1917',
  muted: '#57534e',
} as const;

type IntlSegmenterCtor = new (
  locales?: string | string[],
  options?: { granularity: 'grapheme' | 'word' },
) => { segment(input: string): Iterable<{ segment: string }> };

function getIntlSegmenter(): IntlSegmenterCtor | undefined {
  return (Intl as unknown as { Segmenter?: IntlSegmenterCtor }).Segmenter;
}

export function segmentGraphemes(text: string): string[] {
  if (!text) {
    return [];
  }
  const SegmenterCtor = getIntlSegmenter();
  if (typeof SegmenterCtor === 'function') {
    const segmenter = new SegmenterCtor('km', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

export function segmentWords(text: string): string[] {
  if (!text) {
    return [];
  }
  const SegmenterCtor = getIntlSegmenter();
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

export async function ensurePdfFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts) {
    return;
  }
  try {
    await Promise.all([
      document.fonts.load(`400 22px ${PDF_FONT_FAMILY}`),
      document.fonts.load(`600 24px ${PDF_FONT_FAMILY}`),
      document.fonts.load(`700 44px ${PDF_FONT_FAMILY}`),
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

export type PageCanvasResetOptions = {
  backgroundColor?: string;
  topBarHeight?: number;
  topBarColor?: string;
  scale?: number;
};

function normalizeCanvasScale(scale?: number): number {
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale <= 0) {
    return 1;
  }
  return scale;
}

export function resetA4PageCanvas(
  ctx: CanvasRenderingContext2D,
  options: PageCanvasResetOptions = {},
): void {
  const {
    backgroundColor = PDF_PALETTE.bg,
    topBarHeight = 12,
    topBarColor = PDF_PALETTE.accent,
    scale,
  } = options;

  const inferredScale = ctx.canvas?.width ? ctx.canvas.width / PDF_A4_WIDTH_PX : 1;
  const activeScale = normalizeCanvasScale(scale !== undefined ? scale : inferredScale);

  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(activeScale, 0, 0, activeScale, 0, 0);
  }
  if ('imageSmoothingEnabled' in ctx) {
    ctx.imageSmoothingEnabled = true;
  }
  if ('imageSmoothingQuality' in ctx) {
    ctx.imageSmoothingQuality = 'high';
  }

  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
  if (topBarHeight > 0) {
    ctx.fillStyle = topBarColor;
    ctx.fillRect(0, 0, PDF_A4_WIDTH_PX, topBarHeight);
  }
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([]);
  }
}

export function createA4PageCanvas(options: PageCanvasResetOptions = {}): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const safeScale = normalizeCanvasScale(options.scale);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PDF_A4_WIDTH_PX * safeScale);
  canvas.height = Math.round(PDF_A4_HEIGHT_PX * safeScale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable');
  }

  resetA4PageCanvas(ctx, { ...options, scale: safeScale });
  return { canvas, ctx };
}

export function createTextMeasurer(
  ctx: CanvasRenderingContext2D,
  font: string,
): (sample: string) => number {
  return (sample: string) => {
    ctx.font = font;
    return ctx.measureText(sample).width;
  };
}

export function traceRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  options: {
    fillStyle?: string;
    strokeStyle?: string;
    lineWidth?: number;
  } = {},
): void {
  if (width <= 0 || height <= 0) {
    return;
  }
  traceRoundedRectPath(ctx, x, y, width, height, radius);
  if (options.fillStyle) {
    ctx.fillStyle = options.fillStyle;
    ctx.fill();
  }
  if (options.strokeStyle) {
    ctx.strokeStyle = options.strokeStyle;
    ctx.lineWidth = options.lineWidth ?? 1;
    ctx.stroke();
  }
}

function getSourceImageDimensions(
  image: CanvasImageSource,
  fallbackWidth?: number,
  fallbackHeight?: number,
): { width: number; height: number } {
  if (typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement) {
    return {
      width: image.naturalWidth || fallbackWidth || 0,
      height: image.naturalHeight || fallbackHeight || 0,
    };
  }

  const candidate = image as {
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
    width?: number;
    height?: number;
  };

  const width =
    (typeof candidate.naturalWidth === 'number' && candidate.naturalWidth > 0
      ? candidate.naturalWidth
      : undefined) ??
    (typeof candidate.videoWidth === 'number' && candidate.videoWidth > 0
      ? candidate.videoWidth
      : undefined) ??
    (typeof candidate.width === 'number' && candidate.width > 0 ? candidate.width : undefined) ??
    fallbackWidth ??
    0;

  const height =
    (typeof candidate.naturalHeight === 'number' && candidate.naturalHeight > 0
      ? candidate.naturalHeight
      : undefined) ??
    (typeof candidate.videoHeight === 'number' && candidate.videoHeight > 0
      ? candidate.videoHeight
      : undefined) ??
    (typeof candidate.height === 'number' && candidate.height > 0 ? candidate.height : undefined) ??
    fallbackHeight ??
    0;

  return { width, height };
}

export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  x: number,
  y: number,
  width: number,
  height: number,
  options: {
    radius?: number;
    sourceWidth?: number;
    sourceHeight?: number;
  } = {},
): boolean {
  if (width <= 0 || height <= 0) {
    return false;
  }
  const { width: srcW, height: srcH } = getSourceImageDimensions(
    image,
    options.sourceWidth,
    options.sourceHeight,
  );
  if (srcW <= 0 || srcH <= 0) {
    return false;
  }

  const srcRatio = srcW / srcH;
  const dstRatio = width / height;

  let sx = 0;
  let sy = 0;
  let sWidth = srcW;
  let sHeight = srcH;

  if (srcRatio > dstRatio) {
    sHeight = srcH;
    sWidth = srcH * dstRatio;
    sx = (srcW - sWidth) / 2;
  } else if (srcRatio < dstRatio) {
    sWidth = srcW;
    sHeight = srcW / dstRatio;
    sy = (srcH - sHeight) / 2;
  }

  ctx.save();
  if (options.radius && options.radius > 0) {
    traceRoundedRectPath(ctx, x, y, width, height, options.radius);
  } else {
    ctx.beginPath();
    ctx.rect(x, y, width, height);
  }
  ctx.clip();
  ctx.drawImage(image, sx, sy, sWidth, sHeight, x, y, width, height);
  ctx.restore();
  return true;
}

export function drawPdfFooterStrip(
  ctx: CanvasRenderingContext2D,
  options: {
    shopName: string;
    pageNumber: number;
    totalPages: number;
    marginX: number;
    footerY?: number;
    ruleGap?: number;
    font?: string;
  },
): void {
  const {
    shopName,
    pageNumber,
    totalPages,
    marginX,
    footerY = PDF_A4_HEIGHT_PX - 44,
    ruleGap = 30,
    font = `400 17px ${PDF_FONT_FAMILY}`,
  } = options;

  ctx.strokeStyle = PDF_PALETTE.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, footerY - ruleGap);
  ctx.lineTo(PDF_A4_WIDTH_PX - marginX, footerY - ruleGap);
  ctx.stroke();

  ctx.font = font;
  ctx.fillStyle = PDF_PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(shopName, marginX, footerY);

  const pageLabel = `ទំព័រ ${toKhmerDigits(pageNumber)} / ${toKhmerDigits(totalPages)}`;
  const pageLabelWidth = ctx.measureText(pageLabel).width;
  ctx.fillText(pageLabel, PDF_A4_WIDTH_PX - marginX - pageLabelWidth, footerY);
}
