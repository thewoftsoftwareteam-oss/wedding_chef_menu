export const MAX_TELEGRAM_URL_LENGTH = 3800;

export type TelegramShareUrlResult = {
  url: string;
  isUrlTooLong: boolean;
};

export function normalizeTelegramUsername(username: string): string {
  return username.trim().replace(/^@+/, '');
}

export function buildTelegramChatUrl(username: string): string {
  const normalized = normalizeTelegramUsername(username);
  return `https://t.me/${normalized}`;
}

export function buildTelegramShareUrl(username: string, message: string): TelegramShareUrlResult {
  const baseUrl = buildTelegramChatUrl(username);
  const url = `${baseUrl}?text=${encodeURIComponent(message)}`;
  return {
    url,
    isUrlTooLong: url.length > MAX_TELEGRAM_URL_LENGTH,
  };
}
