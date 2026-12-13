import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CategorySectionHeader } from './CategorySectionHeader';

const KNOWN_CATEGORY_IDS = [
  'appetizers',
  'salads',
  'stir-fries',
  'specials',
  'soups',
  'sides',
  'rice',
  'desserts',
  'drinks',
] as const;

describe('CategorySectionHeader', () => {
  it('renders an h3 heading with optional headingId, Khmer digit count, and zero prices', () => {
    const { container, rerender } = render(
      <CategorySectionHeader
        categoryId="specials"
        title="ម្ហូបពិសេស និងដុត/ចំហុយ"
        dishCount={17}
        headingId="section-specials"
      />,
    );

    const heading = screen.getByRole('heading', {
      level: 3,
      name: 'ម្ហូបពិសេស និងដុត/ចំហុយ',
    });
    expect(heading).toHaveAttribute('id', 'section-specials');
    expect(screen.getByText('១៧ មុខ')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\$|៛|USD|KHR/);

    rerender(
      <CategorySectionHeader
        categoryId="appetizers"
        title="អាហារសាមគ្គី"
        dishCount={0}
      />,
    );
    const updatedHeading = screen.getByRole('heading', {
      level: 3,
      name: 'អាហារសាមគ្គី',
    });
    expect(updatedHeading).not.toHaveAttribute('id');
    expect(screen.getByText('០ មុខ')).toBeInTheDocument();
  });

  it('renders distinct aria-hidden stroke SVG icons for all 9 categories and a utensils fallback for unknown categoryIds', () => {
    const geometriesByCategory = new Map<string, string>();

    for (const categoryId of KNOWN_CATEGORY_IDS) {
      const { container, unmount } = render(
        <CategorySectionHeader
          categoryId={categoryId}
          title={`ប្រភេទ ${categoryId}`}
          dishCount={4}
        />,
      );

      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      expect(svg).toHaveAttribute('focusable', 'false');
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
      expect(svg).toHaveAttribute('data-category-icon', categoryId);

      geometriesByCategory.set(categoryId, svg!.innerHTML);
      unmount();
    }

    expect(new Set(geometriesByCategory.values()).size).toBe(KNOWN_CATEGORY_IDS.length);

    for (const unknownId of ['beverages', 'constructor', 'toString']) {
      const { container, unmount } = render(
        <CategorySectionHeader
          categoryId={unknownId}
          title="ប្រភេទថ្មី"
          dishCount={2}
        />,
      );

      const fallbackSvg = container.querySelector('svg');
      expect(fallbackSvg).not.toBeNull();
      expect(fallbackSvg).toHaveAttribute('aria-hidden', 'true');
      expect(fallbackSvg).toHaveAttribute('focusable', 'false');
      expect(fallbackSvg).toHaveAttribute('data-category-icon', 'default');
      expect(geometriesByCategory.has(fallbackSvg!.innerHTML)).toBe(false);
      unmount();
    }
  });
});
