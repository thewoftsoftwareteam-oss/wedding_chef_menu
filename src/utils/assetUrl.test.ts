import { describe, expect, it } from 'vitest';
import { resolvePublicAssetUrl } from './assetUrl';
import { normalizeBasePath } from './basePath';

describe('normalizeBasePath', () => {
  it('returns root slash for missing, blank, or slash-only inputs', () => {
    expect(normalizeBasePath(undefined)).toBe('/');
    expect(normalizeBasePath('')).toBe('/');
    expect(normalizeBasePath('   ')).toBe('/');
    expect(normalizeBasePath('/')).toBe('/');
    expect(normalizeBasePath('///')).toBe('/');
  });

  it('normalizes subpaths with single leading and trailing slashes', () => {
    expect(normalizeBasePath('wedding_chef_menu')).toBe('/wedding_chef_menu/');
    expect(normalizeBasePath('/wedding_chef_menu')).toBe('/wedding_chef_menu/');
    expect(normalizeBasePath('/wedding_chef_menu/')).toBe('/wedding_chef_menu/');
    expect(normalizeBasePath('nested/subpath/')).toBe('/nested/subpath/');
  });
});

describe('resolvePublicAssetUrl', () => {
  it('keeps empty, external, protocol-relative, data, and blob URLs unchanged', () => {
    expect(resolvePublicAssetUrl('', '/wedding_chef_menu/')).toBe('');
    expect(resolvePublicAssetUrl('https://cdn.example.com/a.webp', '/wedding_chef_menu/')).toBe(
      'https://cdn.example.com/a.webp',
    );
    expect(resolvePublicAssetUrl('http://cdn.example.com/a.webp', '/wedding_chef_menu/')).toBe(
      'http://cdn.example.com/a.webp',
    );
    expect(resolvePublicAssetUrl('//cdn.example.com/a.webp', '/wedding_chef_menu/')).toBe(
      '//cdn.example.com/a.webp',
    );
    expect(resolvePublicAssetUrl('data:image/webp;base64,AAA', '/wedding_chef_menu/')).toBe(
      'data:image/webp;base64,AAA',
    );
    expect(resolvePublicAssetUrl('blob:https://example.com/123', '/wedding_chef_menu/')).toBe(
      'blob:https://example.com/123',
    );
  });

  it('resolves root-relative and subpath-relative public URLs without double-prefixing', () => {
    expect(resolvePublicAssetUrl('/images/fallback.webp', '/')).toBe('/images/fallback.webp');
    expect(resolvePublicAssetUrl('images/fallback.webp', '/')).toBe('/images/fallback.webp');

    expect(resolvePublicAssetUrl('/images/dishes/appetizers-480.webp', '/wedding_chef_menu/')).toBe(
      '/wedding_chef_menu/images/dishes/appetizers-480.webp',
    );
    expect(resolvePublicAssetUrl('images/dishes/appetizers-480.webp', 'wedding_chef_menu')).toBe(
      '/wedding_chef_menu/images/dishes/appetizers-480.webp',
    );
    expect(
      resolvePublicAssetUrl('/wedding_chef_menu/images/fallback.webp', '/wedding_chef_menu/'),
    ).toBe('/wedding_chef_menu/images/fallback.webp');
  });
});
