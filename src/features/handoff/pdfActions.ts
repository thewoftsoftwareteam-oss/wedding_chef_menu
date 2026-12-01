import {
  canSharePdfFile as canShareSharedPdfFile,
  downloadPdfBlob as downloadSharedPdfBlob,
  sharePdfBlob,
} from '../../utils/pdfActions';
import type { HandoffSummary } from './handoffSummary';

export const PDF_FILENAME = 'សន្លឹកមុខម្ហូប.pdf';

export function downloadPdfBlob(blob: Blob, filename: string = PDF_FILENAME): void {
  downloadSharedPdfBlob(blob, filename);
}

export function canSharePdfFile(): boolean {
  return canShareSharedPdfFile(PDF_FILENAME);
}

export async function sharePdfFile(
  blob: Blob,
  summary: HandoffSummary,
): Promise<'shared' | 'cancelled'> {
  return sharePdfBlob(
    blob,
    PDF_FILENAME,
    summary.title,
    `${summary.title} — ${summary.shopName}`,
  );
}
