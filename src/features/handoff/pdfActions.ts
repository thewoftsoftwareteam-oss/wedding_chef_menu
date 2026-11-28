import type { HandoffSummary } from './handoffSummary';

export const PDF_FILENAME = 'សន្លឹកមុខម្ហូប.pdf';

export function downloadPdfBlob(blob: Blob, filename: string = PDF_FILENAME): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Delay revocation slightly so WebKit-based mobile browsers finish initiating the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function canSharePdfFile(): boolean {
  try {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function' ||
      typeof File === 'undefined'
    ) {
      return false;
    }

    const probeFile = new File([''], PDF_FILENAME, { type: 'application/pdf' });
    return Boolean(navigator.canShare({ files: [probeFile] }));
  } catch {
    return false;
  }
}

export async function sharePdfFile(
  blob: Blob,
  summary: HandoffSummary,
): Promise<'shared' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    throw new Error('Web Share API is unavailable');
  }

  const file = new File([blob], PDF_FILENAME, { type: 'application/pdf' });

  try {
    await navigator.share({
      files: [file],
      title: summary.title,
      text: `${summary.title} — ${summary.shopName}`,
    });
    return 'shared';
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return 'cancelled';
    }
    if (
      typeof error === 'object' &&
      error !== null &&
      'name' in error &&
      (error as { name?: unknown }).name === 'AbortError'
    ) {
      return 'cancelled';
    }
    throw error;
  }
}
