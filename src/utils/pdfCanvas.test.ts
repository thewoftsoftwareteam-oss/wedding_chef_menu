import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createA4PageCanvas,
  drawImageCover,
  drawRoundedRect,
  PDF_A4_HEIGHT_PX,
  PDF_A4_WIDTH_PX,
  PDF_PALETTE,
  resetA4PageCanvas,
  segmentGraphemes,
  segmentWords,
  wrapTextLines,
} from './pdfCanvas';

function createMockCanvasContext() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textBaseline: 'alphabetic' as CanvasTextBaseline,
    textAlign: 'left' as CanvasTextAlign,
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

  it('creates an A4 canvas and resets with solid background and optional top bar', () => {
    const mockCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx);

    const { canvas, ctx } = createA4PageCanvas();
    expect(canvas.width).toBe(PDF_A4_WIDTH_PX);
    expect(canvas.height).toBe(PDF_A4_HEIGHT_PX);
    expect(ctx).toBe(mockCtx);
    expect(mockCtx.fillRect).toHaveBeenNthCalledWith(1, 0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
    expect(mockCtx.fillRect).toHaveBeenNthCalledWith(2, 0, 0, PDF_A4_WIDTH_PX, 12);

    (mockCtx.fillRect as ReturnType<typeof vi.fn>).mockClear();
    resetA4PageCanvas(mockCtx, { backgroundColor: PDF_PALETTE.surface, topBarHeight: 0 });
    expect(mockCtx.fillRect).toHaveBeenCalledTimes(1);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, PDF_A4_WIDTH_PX, PDF_A4_HEIGHT_PX);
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
