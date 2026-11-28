import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ShopInfo } from '../../types/menu';
import { Footer } from './Footer';

describe('Footer', () => {
  it('numbers arbitrary addresses sequentially with Khmer numerals', () => {
    const info: ShopInfo = {
      shopName: 'ហាងគំរូ',
      menuTitle: 'មីនុយ',
      tagline: 'សៀមរាប',
      ownerName: 'កែវ ប៊ុនសុង',
      phones: ['092 98 23 00'],
      addresses: ['ទីតាំង A', 'ទីតាំង B', 'ទីតាំង C'],
      serviceNotes: ['សេវាកម្ម'],
      telegramUsername: 'vannceo',
      fallbackImage: '/images/fallback.webp',
    };

    render(<Footer shopInfo={info} />);
    expect(screen.getByText('អាសយដ្ឋានទី១៖')).toBeInTheDocument();
    expect(screen.getByText('អាសយដ្ឋានទី២៖')).toBeInTheDocument();
    expect(screen.getByText('អាសយដ្ឋានទី៣៖')).toBeInTheDocument();
  });
});
