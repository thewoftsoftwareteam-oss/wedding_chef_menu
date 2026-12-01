export const MAX_TELEGRAM_URL_LENGTH = 3800;

export type TelegramShareUrlResult = {
  url: string;
  isUrlTooLong: boolean;
};

const E164_PHONE_RE = /^\+\d{7,15}$/;
const LOCAL_KH_PHONE_RE = /^0[1-9]\d{7,8}$/;
const KH_8_DIGIT_RE = /^\+855(\d{2})(\d{2})(\d{2})(\d{2})$/;
const KH_9_DIGIT_RE = /^\+855(\d{2})(\d{2})(\d{2})(\d{3})$/;
const PHONE_SEPARATOR_RE = /[\s\-().]+/g;

/** Normalizes a Telegram phone target (E.164 or local Cambodian) or `@username` for `t.me` URLs. */
export function normalizeTelegramTarget(target: string): string {
  const trimmed = target.trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.startsWith('+')) {
    const compactPhone = trimmed.replace(PHONE_SEPARATOR_RE, '');
    if (E164_PHONE_RE.test(compactPhone)) {
      return compactPhone;
    }
  } else if (!trimmed.startsWith('@')) {
    const compactLocal = trimmed.replace(PHONE_SEPARATOR_RE, '');
    if (LOCAL_KH_PHONE_RE.test(compactLocal)) {
      return `+855${compactLocal.slice(1)}`;
    }
  }

  return trimmed.replace(/^@+/, '');
}

export function isTelegramPhoneTarget(target: string): boolean {
  return E164_PHONE_RE.test(normalizeTelegramTarget(target));
}

/** Formats a Telegram phone target for human reading without `@`, or prefixes `@` for usernames. */
export function formatTelegramDisplayLabel(target: string): string {
  const normalized = normalizeTelegramTarget(target);
  if (!normalized) {
    return '';
  }

  if (E164_PHONE_RE.test(normalized)) {
    const kh8Match = KH_8_DIGIT_RE.exec(normalized);
    if (kh8Match) {
      return `0${kh8Match[1]} ${kh8Match[2]} ${kh8Match[3]} ${kh8Match[4]}`;
    }

    const kh9Match = KH_9_DIGIT_RE.exec(normalized);
    if (kh9Match) {
      return `0${kh9Match[1]} ${kh9Match[2]} ${kh9Match[3]} ${kh9Match[4]}`;
    }

    return normalized;
  }

  // Never prepend `@` on a raw `+` target even if phone length falls outside E.164 bounds.
  if (normalized.startsWith('+')) {
    return normalized;
  }

  return `@${normalized}`;
}

export function buildTelegramChatUrl(target: string): string {
  const normalized = normalizeTelegramTarget(target);
  return normalized ? `https://t.me/${normalized}` : 'https://t.me/';
}

export function buildTelegramShareUrl(target: string, message: string): TelegramShareUrlResult {
  const baseUrl = buildTelegramChatUrl(target);
  const url = `${baseUrl}?text=${encodeURIComponent(message)}`;
  return {
    url,
    isUrlTooLong: url.length > MAX_TELEGRAM_URL_LENGTH,
  };
}
