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

  it('renders all 3 SITE_INFO addresses and 4 phone links in exact order', () => {
    render(<Footer shopInfo={SITE_INFO} />);

    const addressItems = screen
      .getAllByRole('listitem')
      .filter((item) => item.textContent?.startsWith('អាសយដ្ឋានទី'));
    expect(addressItems.map((item) => item.textContent?.trim())).toEqual([
      'អាសយដ្ឋានទី១៖ ឃុំខ្នារសណ្ដាយ ស្រុកបន្ទាយស្រី ខេត្តសៀមរាប',
      'អាសយដ្ឋានទី២៖ ភូមិខ្នារ សង្កាត់ជ្រាវ ក្រុង/ខេត្តសៀមរាប',
      'អាសយដ្ឋានទី៣៖ ភូមិបន្ទាយស្រី ឃុំដំដែក ស្រុកសូទ្រនិគម ខេត្តសៀមរាប',
    ]);

    const phoneLinks = screen.getAllByRole('link');
    expect(
      phoneLinks.map((link) => ({
        text: link.textContent?.trim(),
        href: link.getAttribute('href'),
      })),
    ).toEqual([
      { text: '092 98 23 00', href: 'tel:092982300' },
      { text: '012 67 30 49', href: 'tel:012673049' },
      { text: '0888 98 23 00', href: 'tel:0888982300' },
      { text: '096 49 78 343', href: 'tel:0964978343' },
    ]);
  });
});
