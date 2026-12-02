import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createA4PageCanvas,
  drawImageCover,
  drawRoundedRect,
  PDF_A4_HEIGHT_PX,
  PDF_A4_WIDTH_PX,
  PDF_PALETTE,
  PDF_QUALITY_CONFIG,
  resetA4PageCanvas,
  segmentGraphemes,
  segmentWords,
  wrapTextLines,
} from './pdfCanvas';

function createMockCanvasContext(canvas?: HTMLCanvasElement) {
  return {
    ...(canvas ? { canvas } : {}),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textBaseline: 'alphabetic' as CanvasTextBaseline,
    textAlign: 'left' as CanvasTextAlign,
    imageSmoothingEnabled: false,
    imageSmoothingQuality: 'low' as ImageSmoothingQuality,
    setTransform: vi.fn(),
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
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
  } as unknown as CanvasRenderingContext2D;
}

describe('pdfCanvas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exports standard (150 DPI) and print (300 DPI) PDF quality presets', () => {
    expect(PDF_QUALITY_CONFIG).toEqual({
      standard: { scale: 1, dpi: 150, jpegQuality: 0.85 },
      print: { scale: 2, dpi: 300, jpegQuality: 0.92 },
    });
  });

  it('creates an A4 canvas at default scale 1 and resets with solid background and optional top bar', () => {
    const mockCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx);

    const { canvas, ctx } = createA4PageCanvas();
    expect(canvas.width).toBe(PDF_A4_WIDTH_PX);
    expect(canvas.height).toBe(PDF_A4_HEIGHT_PX);
    expect(ctx).toBe(mockCtx);
    expect(mockCtx.setTransform).toHaveBeenCalledWith(1, 0, 0, 1, 0, 0);
    expect(mockCtx.imageSmoothingEnabled).toBe(true);
    expect(mockCtx.imageSmoothingQuality).toBe('high');
    expect(mockCtx.fillRect).toHaveBeenNthCalledWith(1, 0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
    expect(mockCtx.fillRect).toHaveBeenNthCalledWith(2, 0, 0, PDF_A4_WIDTH_PX, 12);

    (mockCtx.fillRect as ReturnType<typeof vi.fn>).mockClear();
    resetA4PageCanvas(mockCtx, { backgroundColor: PDF_PALETTE.surface, topBarHeight: 0 });
    expect(mockCtx.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);
    expect(mockCtx.fillRect).toHaveBeenCalledTimes(1);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
  });

  it('creates a 300 DPI scaled A4 canvas (2480x3508) and preserves inferred scale across follow-up resets', () => {
    const originalCreateElement = document.createElement.bind(document);
    let mockCtx!: CanvasRenderingContext2D;

    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        mockCtx = createMockCanvasContext(el as HTMLCanvasElement);
        vi.spyOn(el as HTMLCanvasElement, 'getContext').mockReturnValue(mockCtx);
      }
      return el;
    }) as typeof document.createElement);

    const { canvas, ctx } = createA4PageCanvas({ scale: 2, topBarHeight: 0 });
    expect(canvas.width).toBe(2480);
    expect(canvas.height).toBe(3508);
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(ctx.imageSmoothingEnabled).toBe(true);
    expect(ctx.imageSmoothingQuality).toBe('high');

    (ctx.setTransform as ReturnType<typeof vi.fn>).mockClear();
    (ctx.fillRect as ReturnType<typeof vi.fn>).mockClear();
    ctx.imageSmoothingQuality = 'low';

    // Follow-up page reset without explicit scale must infer scale = 2 from ctx.canvas.width (2480)
    resetA4PageCanvas(ctx, { backgroundColor: PDF_PALETTE.surface, topBarHeight: 24 });
    expect(ctx.setTransform).toHaveBeenCalledTimes(1);
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(ctx.imageSmoothingQuality).toBe('high');
    expect(ctx.fillRect).toHaveBeenNthCalledWith(1, 0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
    expect(ctx.fillRect).toHaveBeenNthCalledWith(2, 0, 0, PDF_A4_WIDTH_PX, 24);
  });

  it('falls back safely to scale 1 for invalid/non-finite/non-positive scales and minimal mock contexts', () => {
    const minimalCtx = {
      fillStyle: '',
      textBaseline: 'alphabetic' as CanvasTextBaseline,
      textAlign: 'left' as CanvasTextAlign,
      fillRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(minimalCtx);

    for (const invalidScale of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const { canvas } = createA4PageCanvas({ scale: invalidScale });
      expect(canvas.width).toBe(PDF_A4_WIDTH_PX);
      expect(canvas.height).toBe(PDF_A4_HEIGHT_PX);
    }

    const trackedCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(trackedCtx);
    createA4PageCanvas({ scale: -3 });
    expect(trackedCtx.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);

    resetA4PageCanvas(trackedCtx, { scale: Number.NaN });
    expect(trackedCtx.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0);
  });

  it('throws when Canvas 2D context is unavailable', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(() => createA4PageCanvas()).toThrow('Canvas 2D context is unavailable');
  });

  it('draws rounded rectangles with fill and stroke without gradients', () => {
    const mockCtx = createMockCanvasContext();
    drawRoundedRect(mockCtx, 20, 40, 200, 100, 16, {
      fillStyle: PDF_PALETTE.surface,
      strokeStyle: PDF_PALETTE.border,
      lineWidth: 2,
    });

    expect(mockCtx.beginPath).toHaveBeenCalledTimes(1);
    expect(mockCtx.quadraticCurveTo).toHaveBeenCalledTimes(4);
    expect(mockCtx.closePath).toHaveBeenCalledTimes(1);
    expect(mockCtx.fill).toHaveBeenCalledTimes(1);
    expect(mockCtx.stroke).toHaveBeenCalledTimes(1);
    expect(mockCtx.fillStyle).toBe(PDF_PALETTE.surface);
    expect(mockCtx.strokeStyle).toBe(PDF_PALETTE.border);
    expect(mockCtx.lineWidth).toBe(2);
  });

  it('center-crops wider and taller images cleanly in drawImageCover and skips zero-sized sources', () => {
    const mockCtx = createMockCanvasContext();

    // Wider source (800x400, 2:1) into 4:3 target (400x300) -> crops horizontally
    const wideSource = { naturalWidth: 800, naturalHeight: 400 } as unknown as CanvasImageSource;
    expect(drawImageCover(mockCtx, wideSource, 10, 20, 400, 300, { radius: 12 })).toBe(true);
    expect(mockCtx.save).toHaveBeenCalledTimes(1);
    expect(mockCtx.clip).toHaveBeenCalledTimes(1);
    expect(mockCtx.drawImage).toHaveBeenCalledWith(
      wideSource,
      expect.closeTo(133.33, 1),
      0,
      expect.closeTo(533.33, 1),
      400,
      10,
      20,
      400,
      300,
    );
    expect(mockCtx.restore).toHaveBeenCalledTimes(1);

    // Taller source (400x600, 2:3) into 4:3 target (400x300) -> crops vertically
    (mockCtx.drawImage as ReturnType<typeof vi.fn>).mockClear();
    const tallSource = { naturalWidth: 400, naturalHeight: 600 } as unknown as CanvasImageSource;
    expect(drawImageCover(mockCtx, tallSource, 0, 0, 400, 300)).toBe(true);
    expect(mockCtx.drawImage).toHaveBeenCalledWith(tallSource, 0, 150, 400, 300, 0, 0, 400, 300);

    // Zero-dimension source returns false without drawing
    (mockCtx.drawImage as ReturnType<typeof vi.fn>).mockClear();
    const emptySource = { naturalWidth: 0, naturalHeight: 0 } as unknown as CanvasImageSource;
    expect(drawImageCover(mockCtx, emptySource, 0, 0, 400, 300)).toBe(false);
    expect(mockCtx.drawImage).not.toHaveBeenCalled();
  });

  it('segments Khmer words and graphemes safely during line wrapping', () => {
    const sample = 'ត្រីតុកែចំហុយទឹកស៊ីអ៊ីវ';
    expect(segmentGraphemes(sample).join('')).toBe(sample);
    expect(segmentWords('សម្ល និងស៊ុប').join('')).toBe('សម្ល និងស៊ុប');

    const lines = wrapTextLines(sample, 50, (text) => segmentGraphemes(text).length * 10);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(sample);
    for (const line of lines) {
      expect(line.startsWith('\u17D2')).toBe(false);
    }
  });
});
