import { describe, expect, it } from 'vitest';
import rawIndexHtml from '../../index.html?raw';
import {
  DEFAULT_SITE_URL,
  injectSiteMetaPlaceholders,
  resolveSiteMetaUrls,
} from './siteMeta';

describe('siteMeta', () => {
  it('resolves default site URL and og-thumbnail URL', () => {
    expect(resolveSiteMetaUrls()).toEqual({
      siteUrl: DEFAULT_SITE_URL,
      ogImageUrl: `${DEFAULT_SITE_URL}images/og-thumbnail.webp`,
    });
  });

  it('merges origin-only URL with subpath base path and normalizes trailing slash', () => {
    expect(resolveSiteMetaUrls('https://example.github.io', '/wedding_chef_menu/')).toEqual({
      siteUrl: 'https://example.github.io/wedding_chef_menu/',
      ogImageUrl: 'https://example.github.io/wedding_chef_menu/images/og-thumbnail.webp',
    });

    expect(
      resolveSiteMetaUrls('https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu', '/'),
    ).toEqual({
      siteUrl: 'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/',
      ogImageUrl:
        'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/images/og-thumbnail.webp',
    });

    expect(resolveSiteMetaUrls('https://custom.example.com/', '/')).toEqual({
      siteUrl: 'https://custom.example.com/',
      ogImageUrl: 'https://custom.example.com/images/og-thumbnail.webp',
    });
  });

  it('injects all canonical, Open Graph, and Twitter tags cleanly in index.html', () => {
    const urls = resolveSiteMetaUrls(
      'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/',
      '/wedding_chef_menu/',
    );
    const transformed = injectSiteMetaPlaceholders(
      rawIndexHtml.replaceAll('%BASE_URL%', '/wedding_chef_menu/'),
      urls,
    );

    expect(transformed).not.toMatch(/%[A-Z0-9_]+%/);

    const doc = new DOMParser().parseFromString(transformed, 'text/html');
    const getMetaByProperty = (prop: string) =>
      doc.querySelector(`meta[property="${prop}"]`)?.getAttribute('content');
    const getMetaByName = (name: string) =>
      doc.querySelector(`meta[name="${name}"]`)?.getAttribute('content');

    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/',
    );
    expect(doc.querySelector('link[rel="icon"]')?.getAttribute('href')).toBe(
      '/wedding_chef_menu/images/favicon.webp',
    );

    expect(getMetaByProperty('og:type')).toBe('website');
    expect(getMetaByProperty('og:locale')).toBe('km_KH');
    expect(getMetaByProperty('og:site_name')).toBeTruthy();
    expect(getMetaByProperty('og:title')).toBeTruthy();
    expect(getMetaByProperty('og:description')).toBeTruthy();
    expect(getMetaByProperty('og:url')).toBe(
      'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/',
    );
    expect(getMetaByProperty('og:image')).toBe(
      'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/images/og-thumbnail.webp',
    );
    expect(getMetaByProperty('og:image:type')).toBe('image/webp');
    expect(getMetaByProperty('og:image:width')).toBe('1200');
    expect(getMetaByProperty('og:image:height')).toBe('630');
    expect(getMetaByProperty('og:image:alt')).toBeTruthy();

    expect(getMetaByName('twitter:card')).toBe('summary_large_image');
    expect(getMetaByName('twitter:title')).toBeTruthy();
    expect(getMetaByName('twitter:description')).toBeTruthy();
    expect(getMetaByName('twitter:image')).toBe(
      'https://thewoftsoftwareteam-oss.github.io/wedding_chef_menu/images/og-thumbnail.webp',
    );
    expect(getMetaByName('twitter:image:alt')).toBeTruthy();
  });
});
