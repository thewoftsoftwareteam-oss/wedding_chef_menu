import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSharePdfFile, downloadPdfBlob, sharePdfBlob } from './pdfActions';

describe('pdfActions', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  afterEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      value: originalCreateObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: originalRevokeObjectURL,
      configurable: true,
      writable: true,
    });
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('downloads a PDF blob with the provided filename and revokes object URL after delay', () => {
    vi.useFakeTimers();
    const createUrlMock = vi.fn().mockReturnValue('blob:https://example.test/book-1');
    const revokeUrlMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createUrlMock,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeUrlMock,
      configurable: true,
      writable: true,
    });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    downloadPdfBlob(blob, 'សៀវភៅមុខម្ហូប.pdf');

    expect(createUrlMock).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrlMock).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(revokeUrlMock).toHaveBeenCalledWith('blob:https://example.test/book-1');
  });

  it('detects Web Share file capability safely and handles AbortError vs real errors', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    expect(canSharePdfFile()).toBe(false);

    const canShareMock = vi.fn().mockReturnValue(true);
    const shareMock = vi
      .fn()
      .mockRejectedValueOnce({ name: 'AbortError' })
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('Share failed'));

    Object.defineProperty(navigator, 'canShare', { value: canShareMock, configurable: true });
    Object.defineProperty(navigator, 'share', { value: shareMock, configurable: true });

    expect(canSharePdfFile('សៀវភៅមុខម្ហូប.pdf')).toBe(true);

    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    await expect(sharePdfBlob(blob, 'សៀវភៅមុខម្ហូប.pdf', 'សៀវភៅមុខម្ហូប')).resolves.toBe(
      'cancelled',
    );
    await expect(sharePdfBlob(blob, 'សៀវភៅមុខម្ហូប.pdf', 'សៀវភៅមុខម្ហូប')).resolves.toBe(
      'shared',
    );
    await expect(sharePdfBlob(blob, 'សៀវភៅមុខម្ហូប.pdf', 'សៀវភៅមុខម្ហូប')).rejects.toThrow(
      'Share failed',
    );

    const firstCallPayload = shareMock.mock.calls[1][0] as ShareData;
    expect(firstCallPayload.title).toBe('សៀវភៅមុខម្ហូប');
    expect(firstCallPayload.files).toHaveLength(1);
    expect(firstCallPayload.files![0].name).toBe('សៀវភៅមុខម្ហូប.pdf');
    expect(firstCallPayload.files![0].type).toBe('application/pdf');
  });
});
