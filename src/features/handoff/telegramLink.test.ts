import { describe, expect, it } from 'vitest';
import {
  buildTelegramChatUrl,
  buildTelegramShareUrl,
  MAX_TELEGRAM_URL_LENGTH,
} from './telegramLink';

describe('telegramLink', () => {
  it('builds chat and encoded share URLs without @ in path', () => {
    expect(buildTelegramChatUrl('@vannceo')).toBe('https://t.me/vannceo');
    expect(buildTelegramChatUrl('vannceo')).toBe('https://t.me/vannceo');

    const { url, isUrlTooLong } = buildTelegramShareUrl('vannceo', 'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(url.startsWith('https://t.me/vannceo?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe('សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(isUrlTooLong).toBe(false);
  });

  it('flags oversized Telegram URLs cleanly', () => {
    const longMsg = 'ក'.repeat(MAX_TELEGRAM_URL_LENGTH);
    const { isUrlTooLong } = buildTelegramShareUrl('vannceo', longMsg);
    expect(isUrlTooLong).toBe(true);
  });
});
