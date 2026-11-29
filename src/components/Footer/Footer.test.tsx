import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SITE_INFO } from '../../data/site';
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

  it('renders standardized Khmer service heading and SITE_INFO copy', () => {
    const { container } = render(<Footer shopInfo={SITE_INFO} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'សេវាកម្ម និងការកុម្ម៉ង់' }),
    ).toBeInTheDocument();

    const text = container.textContent ?? '';
    expect(text).toContain('ឃុំខ្នារសណ្ដាយ');
    expect(text).toContain('កុម្ម៉ង់');
    expect(text).toContain('សម្អាងការ');
    expect(text).toContain('ជាងថតវីដេអូ និងរូបសន្លឹក');
    expect(text).toContain('សម្រាប់ជួល');

    for (const legacy of [
      'ការកម្ម៉ង់',
      'សណ្តាយ',
      'អាចកម្មង់',
      'សំអាងការ',
      'វីដេអូរសន្លឹក',
      'សំរាប់ជួល',
    ]) {
      expect(text).not.toContain(legacy);
    }
  });
});
