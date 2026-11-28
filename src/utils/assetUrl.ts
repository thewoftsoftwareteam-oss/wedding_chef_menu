import { normalizeBasePath } from './basePath';

const EXTERNAL_OR_INLINE_URL_RE = /^(https?:|\/\/|data:|blob:)/i;

export function resolvePublicAssetUrl(
  assetPath: string,
  baseUrl: string = import.meta.env.BASE_URL,
): string {
  const trimmed = assetPath.trim();
  if (!trimmed || EXTERNAL_OR_INLINE_URL_RE.test(trimmed)) {
    return assetPath;
  }

  const normalizedBase = normalizeBasePath(baseUrl);
  const relativePath = trimmed.replace(/^\/+/, '');
  const rootedPath = `/${relativePath}`;

  if (normalizedBase === '/') {
    return rootedPath;
  }

  if (rootedPath.startsWith(normalizedBase)) {
    return rootedPath;
  }

  return `${normalizedBase}${relativePath}`;
}
