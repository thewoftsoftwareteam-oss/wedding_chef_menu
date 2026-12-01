export function downloadPdfBlob(blob: Blob, filename: string): void {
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

export function canSharePdfFile(probeFilename = 'document.pdf'): boolean {
  try {
    if (
      typeof navigator === 'undefined' ||
      typeof navigator.share !== 'function' ||
      typeof navigator.canShare !== 'function' ||
      typeof File === 'undefined'
    ) {
      return false;
    }

    const probeFile = new File([''], probeFilename, { type: 'application/pdf' });
    return Boolean(navigator.canShare({ files: [probeFile] }));
  } catch {
    return false;
  }
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true;
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

export async function sharePdfBlob(
  blob: Blob,
  filename: string,
  title: string,
  text?: string,
): Promise<'shared' | 'cancelled'> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof File === 'undefined'
  ) {
    throw new Error('Web Share API is unavailable');
  }

  const file = new File([blob], filename, { type: 'application/pdf' });

  try {
    await navigator.share({
      files: [file],
      title,
      text: text ?? title,
    });
    return 'shared';
  } catch (error) {
    if (isAbortError(error)) {
      return 'cancelled';
    }
    throw error;
  }
}
