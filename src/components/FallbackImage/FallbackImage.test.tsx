import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FallbackImage } from './FallbackImage';

describe('FallbackImage', () => {
  it('resolves src, srcSet, high-res src, and fallback URL under root base path', () => {
    render(
      <FallbackImage
        src="/images/dishes/appetizers-480.webp"
        src960="/images/dishes/appetizers-960.webp"
        fallbackSrc="/images/fallback.webp"
        baseUrl="/"
        alt="ប្រហិតស្រួយ"
        width={480}
        height={360}
        sizes="320px"
      />,
    );

    const img = screen.getByRole('img', { name: 'ប្រហិតស្រួយ' });
    expect(img).toHaveAttribute('src', '/images/dishes/appetizers-480.webp');
    expect(img).toHaveAttribute(
      'srcset',
      '/images/dishes/appetizers-480.webp 480w, /images/dishes/appetizers-960.webp 960w',
    );

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', '/images/fallback.webp');
    expect(img).not.toHaveAttribute('srcset');
  });

  it('prefixes src, src960, srcSet, and error fallback cleanly under subpath BASE_URL', () => {
    render(
      <FallbackImage
        src="/images/dishes/appetizers-480.webp"
        src960="/images/dishes/appetizers-960.webp"
        preferHighRes
        fallbackSrc="/images/fallback.webp"
        baseUrl="/wedding_chef_menu/"
        alt="ប្រហិតស្រួយ"
        width={960}
        height={720}
        sizes="544px"
      />,
    );

    const img = screen.getByRole('img', { name: 'ប្រហិតស្រួយ' });
    expect(img).toHaveAttribute('src', '/wedding_chef_menu/images/dishes/appetizers-960.webp');
    expect(img).toHaveAttribute(
      'srcset',
      '/wedding_chef_menu/images/dishes/appetizers-480.webp 480w, /wedding_chef_menu/images/dishes/appetizers-960.webp 960w',
    );

    fireEvent.error(img);
    expect(img).toHaveAttribute('src', '/wedding_chef_menu/images/fallback.webp');
    expect(img).not.toHaveAttribute('srcset');
  });
});
