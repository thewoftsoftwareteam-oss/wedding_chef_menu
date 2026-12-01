import { describe, expect, it } from 'vitest';
import {
  buildTelegramChatUrl,
  buildTelegramShareUrl,
  formatTelegramDisplayLabel,
  isTelegramPhoneTarget,
  MAX_TELEGRAM_URL_LENGTH,
  normalizeTelegramTarget,
} from './telegram';

describe('telegram helpers', () => {
  it('normalizes E.164 phones, local Cambodian numbers, usernames, and blank targets', () => {
    expect(normalizeTelegramTarget('+855964978343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('+855 96 49 78 343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('+855 (96) 49-78.343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('096 49 78 343')).toBe('+855964978343');
    expect(normalizeTelegramTarget('092-98-23-00')).toBe('+85592982300');
    expect(normalizeTelegramTarget('+1 415 555 2671')).toBe('+14155552671');
    expect(normalizeTelegramTarget('@vannceo')).toBe('vannceo');
    expect(normalizeTelegramTarget('@@vannceo')).toBe('vannceo');
    expect(normalizeTelegramTarget('vannceo')).toBe('vannceo');
    expect(normalizeTelegramTarget('')).toBe('');
    expect(normalizeTelegramTarget('   ')).toBe('');
    expect(normalizeTelegramTarget(' @ ')).toBe('');
  });

  it('detects phone targets accurately across E.164, local Cambodian, and username inputs', () => {
    expect(isTelegramPhoneTarget('+855964978343')).toBe(true);
    expect(isTelegramPhoneTarget('+855 96 49 78 343')).toBe(true);
    expect(isTelegramPhoneTarget('096 49 78 343')).toBe(true);
    expect(isTelegramPhoneTarget('+1 415 555 2671')).toBe(true);
    expect(isTelegramPhoneTarget('@vannceo')).toBe(false);
    expect(isTelegramPhoneTarget('vannceo')).toBe(false);
    expect(isTelegramPhoneTarget('')).toBe(false);
    expect(isTelegramPhoneTarget('   ')).toBe(false);
  });

  it('formats Cambodian 8/9-digit phones, international E.164 phones, and usernames without @+', () => {
    expect(formatTelegramDisplayLabel('+855964978343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('+855 96 49 78 343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('096 49 78 343')).toBe('096 49 78 343');
    expect(formatTelegramDisplayLabel('+85592982300')).toBe('092 98 23 00');
    expect(formatTelegramDisplayLabel('092 98 23 00')).toBe('092 98 23 00');
    expect(formatTelegramDisplayLabel('+1 415 555 2671')).toBe('+14155552671');
    expect(formatTelegramDisplayLabel('@vannceo')).toBe('@vannceo');
    expect(formatTelegramDisplayLabel('vannceo')).toBe('@vannceo');
    expect(formatTelegramDisplayLabel('')).toBe('');
    expect(formatTelegramDisplayLabel('   ')).toBe('');

    for (const phoneInput of [
      '+855964978343',
      '+855 96 49 78 343',
      '096 49 78 343',
      '+1 415 555 2671',
    ]) {
      const label = formatTelegramDisplayLabel(phoneInput);
      expect(label.startsWith('@')).toBe(false);
      expect(label).not.toContain('@+');
    }
  });

  it('builds t.me chat and encoded share URLs for phones, usernames, and blank targets without @+', () => {
    expect(buildTelegramChatUrl('+855964978343')).toBe('https://t.me/+855964978343');
    expect(buildTelegramChatUrl('+855 96 49 78 343')).toBe('https://t.me/+855964978343');
    expect(buildTelegramChatUrl('096 49 78 343')).toBe('https://t.me/+855964978343');
    expect(buildTelegramChatUrl('+1 415 555 2671')).toBe('https://t.me/+14155552671');
    expect(buildTelegramChatUrl('@vannceo')).toBe('https://t.me/vannceo');
    expect(buildTelegramChatUrl('vannceo')).toBe('https://t.me/vannceo');
    expect(buildTelegramChatUrl('')).toBe('https://t.me/');
    expect(buildTelegramChatUrl('   ')).toBe('https://t.me/');

    const phoneShare = buildTelegramShareUrl('+855964978343', 'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(phoneShare.url.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    expect(phoneShare.url).not.toContain('@+');
    expect(decodeURIComponent(phoneShare.url.split('?text=')[1])).toBe(
      'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ',
    );
    expect(phoneShare.isUrlTooLong).toBe(false);

    const localPhoneShare = buildTelegramShareUrl('096 49 78 343', 'សួស្តី');
    expect(localPhoneShare.url.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    expect(localPhoneShare.url).not.toContain('@+');

    const usernameShare = buildTelegramShareUrl('@vannceo', 'សន្លឹកមុខម្ហូប\n១. ប្រហិតស្រួយ');
    expect(usernameShare.url.startsWith('https://t.me/vannceo?text=')).toBe(true);
    expect(usernameShare.isUrlTooLong).toBe(false);
  });

  it('flags oversized Telegram URLs cleanly for both phone and username targets', () => {
    const longMsg = 'ក'.repeat(MAX_TELEGRAM_URL_LENGTH);
    expect(buildTelegramShareUrl('+855964978343', longMsg).isUrlTooLong).toBe(true);
    expect(buildTelegramShareUrl('vannceo', longMsg).isUrlTooLong).toBe(true);
  });
});
