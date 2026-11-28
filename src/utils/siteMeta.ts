import { normalizeBasePath } from './basePath';

export const DEFAULT_SITE_URL = 'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/';

export type SiteMetaUrls = {
  siteUrl: string;
  ogImageUrl: string;
};

export function resolveSiteMetaUrls(rawSiteUrl?: string, rawBasePath?: string): SiteMetaUrls {
  const candidate = rawSiteUrl?.trim() || DEFAULT_SITE_URL;
  const parsed = new URL(candidate);
  const normalizedBase = normalizeBasePath(rawBasePath);

  if ((parsed.pathname === '/' || parsed.pathname === '') && normalizedBase !== '/') {
    parsed.pathname = normalizedBase;
  } else {
    parsed.pathname = normalizeBasePath(parsed.pathname);
  }

  const siteUrl = `${parsed.origin}${parsed.pathname}`;
  const ogImageUrl = `${siteUrl}images/og-thumbnail.webp`;

  return { siteUrl, ogImageUrl };
}

export function injectSiteMetaPlaceholders(html: string, urls: SiteMetaUrls): string {
  return html
    .replaceAll('%SITE_URL%', urls.siteUrl)
    .replaceAll('%OG_IMAGE_URL%', urls.ogImageUrl);
}
