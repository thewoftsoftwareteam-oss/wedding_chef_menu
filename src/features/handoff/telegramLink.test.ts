import { describe, expect, it } from 'vitest';
import {
  buildTelegramChatUrl,
  buildTelegramShareUrl,
  formatTelegramDisplayLabel,
  isTelegramPhoneTarget,
  MAX_TELEGRAM_URL_LENGTH,
  normalizeTelegramTarget,
} from './telegramLink';

describe('telegramLink re-exports', () => {
  it('supports phone targets, usernames, and blank values cleanly without @+', () => {
    expect(normalizeTelegramTarget('+855 96 49 78 343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('096 49 78 343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('@vannceo')).toBe('vannceo');

    expect(isTelegramPhoneTarget('+855964978343')).toBe(true);
    expect(isTelegramPhoneTarget('+1 415 555 2671')).toBe(true);
    expect(isTelegramPhoneTarget('vannceo')).toBe(false);
    expect(isTelegramPhoneTarget('')).toBe(false);

    expect(formatTelegramDisplayLabel('+855964978343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('+855 96 49 78 343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('096 49 78 343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('+1 415 555 2671')).toBe('+14155552671');
    expect(formatTelegramDisplayLabel('@vannceo')).toBe('@vannceo');
    expect(formatTelegramDisplayLabel('vannceo')).toBe('@vannceo');
    expect(formatTelegramDisplayLabel('')).toBe('');

    expect(buildTelegramChatUrl('+855964978343')).toBe('https://t.me/+855964978343');
    expect(buildTelegramChatUrl('096 49 78 343')).toBe('https://t.me/+855964978343');
    expect(buildTelegramChatUrl('@vannceo')).toBe('https://t.me/vannceo');
    expect(buildTelegramChatUrl('')).toBe('https://t.me/');

    const phoneShare = buildTelegramShareUrl('+855964978343', 'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(phoneShare.url.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    expect(phoneShare.url).not.toContain('@+');
    expect(decodeURIComponent(phoneShare.url.split('?text=')[1])).toBe(
      'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ',
    );
    expect(phoneShare.isUrlTooLong).toBe(false);

    const usernameShare = buildTelegramShareUrl('vannceo', 'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(usernameShare.url.startsWith('https://t.me/vannceo?text=')).toBe(true);
    expect(usernameShare.isUrlTooLong).toBe(false);
  });

  it('flags oversized Telegram URLs cleanly', () => {
    const longMsg = 'ក'.repeat(MAX_TELEGRAM_URL_LENGTH);
    expect(buildTelegramShareUrl('+855964978343', longMsg).isUrlTooLong).toBe(true);
    expect(buildTelegramShareUrl('vannceo', longMsg).isUrlTooLong).toBe(true);
  });
});
