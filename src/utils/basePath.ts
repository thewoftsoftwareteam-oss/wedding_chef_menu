export function normalizeBasePath(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }

  const stripped = trimmed.replace(/^\/+|\/+$/g, '');
  if (!stripped) {
    return '/';
  }

  return `/${stripped}/`;
}
