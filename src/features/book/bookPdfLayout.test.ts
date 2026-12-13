import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
import { SITE_INFO } from '../../data/site';
import type { Category, Dish } from '../../types/menu';
import { buildDigitalBookModel } from './bookModel';
import {
  buildDigitalBookPdfLayout,
  DISH_COLUMNS,
  DISH_ROW_GAP,
  DISH_ROW_HEIGHT,
  extractOrderedCategoryGroups,
  INNER_BODY_BOTTOM,
  INNER_BODY_TOP,
  SECTION_GAP,
  SECTION_HEADER_BOTTOM_GAP,
  SECTION_HEADER_BOX_HEIGHT,
  SECTION_HEADER_HEIGHT,
} from './bookPdfLayout';

function makeDishes(categoryId: string, count: number, startOrder = 1): Dish[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${categoryId}-d-${idx + 1}`,
    name: `ម្ហូប ${categoryId} ${idx + 1}`,
    categoryId,
    image: '/images/fallback.webp',
    imageAlt: `ម្ហូប ${categoryId} ${idx + 1}`,
    order: startOrder + idx,
    isPublished: true,
  }));
}

describe('bookPdfLayout', () => {
  it('exposes tuned A4 geometry constants for legible Khmer cards and banners', () => {
    expect(INNER_BODY_TOP).toBe(102);
    expect(INNER_BODY_BOTTOM).toBe(1654);
    expect(SECTION_GAP).toBe(24);
    expect(SECTION_HEADER_BOX_HEIGHT).toBe(68);
    expect(SECTION_HEADER_BOTTOM_GAP).toBe(14);
    expect(SECTION_HEADER_HEIGHT).toBe(82);
    expect(DISH_ROW_HEIGHT).toBe(432);
    expect(DISH_ROW_GAP).toBe(18);
    expect(DISH_COLUMNS).toBe(2);
  });

  it('compacts the full 123-dish catalog continuously, preserves all published dishes and numbering, and aligns TOC pages', () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });
    const layout = buildDigitalBookPdfLayout(model);

    expect(layout.totalPages).toBe(27);
    expect(layout.totalPages).toBeLessThan(model.totalPages);
    expect(layout.pages).toHaveLength(layout.totalPages);
    expect(layout.pages[0].kind).toBe('cover');
    expect(layout.pages[1].kind).toBe('toc');
    expect(layout.pages[layout.pages.length - 1].kind).toBe('back-cover');

    // Every page has sequential 1-based pageNumber and unified totalPages
    layout.pages.forEach((page, index) => {
      expect(page.pageNumber).toBe(index + 1);
      expect(page.totalPages).toBe(layout.totalPages);
    });

    const tocPage = layout.pages[1];
    expect(tocPage.kind === 'toc' && tocPage.entries).toEqual(layout.tocEntries);

    const flowPages = layout.pages.filter((page) => page.kind === 'category-flow');
    const sharedPageNumbers = flowPages
      .filter((page) => page.sections.length > 1)
      .map((page) => page.pageNumber);
    expect(sharedPageNumbers).toEqual([7, 12, 21]);

    // Geometry invariants: never exceed body bounds, maintain SECTION_GAP, and never orphan headers
    for (const flowPage of flowPages) {
      expect(flowPage.sections.length).toBeGreaterThanOrEqual(1);
      flowPage.sections.forEach((section, idx) => {
        expect(section.rows.length).toBeGreaterThanOrEqual(1);
        expect(section.dishes.length).toBeGreaterThanOrEqual(1);
        expect(section.y).toBeGreaterThanOrEqual(INNER_BODY_TOP);
        expect(section.y + section.height).toBeLessThanOrEqual(INNER_BODY_BOTTOM);
        if (idx === 0) {
          expect(section.y).toBe(INNER_BODY_TOP);
        } else {
          const prev = flowPage.sections[idx - 1];
          expect(section.y).toBe(prev.y + prev.height + SECTION_GAP);
        }
      });
    }

    // Collect all rendered category dishes & verify 123 total, exact order, no duplicates, no unpublished items
    const publishedDishes = DISHES.filter((d) => d.isPublished);
    expect(publishedDishes).toHaveLength(123);

    const seenDishIds: string[] = [];
    const seenSectionsByCategory = new Map<
      string,
      Array<{ pageNumber: number; isContinuation: boolean; startDishIndex: number; count: number; total: number }>
    >();

    for (const flowPage of flowPages) {
      for (const section of flowPage.sections) {
        for (const dish of section.dishes) {
          seenDishIds.push(dish.id);
        }
        const list = seenSectionsByCategory.get(section.category.id) ?? [];
        list.push({
          pageNumber: flowPage.pageNumber,
          isContinuation: section.isContinuation,
          startDishIndex: section.startDishIndex,
          count: section.dishes.length,
          total: section.categoryDishTotal,
        });
        seenSectionsByCategory.set(section.category.id, list);
      }
    }

    expect(seenDishIds).toHaveLength(123);
    expect(new Set(seenDishIds).size).toBe(123);
    expect(seenDishIds).not.toContain('dish-75');
    expect(seenDishIds).not.toContain('dish-11');
    expect(seenDishIds).not.toContain('dish-extra-roti');

    // Every category slice tracks continuous startDishIndex & matches TOC pageNumber/pageCount
    for (const category of CATEGORIES) {
      const slices = seenSectionsByCategory.get(category.id) ?? [];
      expect(slices.length).toBeGreaterThan(0);

      let expectedOffset = 0;
      slices.forEach((slice, idx) => {
        expect(slice.isContinuation).toBe(idx > 0);
        expect(slice.startDishIndex).toBe(expectedOffset);
        expectedOffset += slice.count;
      });
      expect(expectedOffset).toBe(slices[0].total);

      const tocEntry = layout.tocEntries.find(
        (entry) => entry.kind === 'category' && entry.categoryId === category.id,
      );
      expect(tocEntry).toBeDefined();
      expect(tocEntry?.pageNumber).toBe(slices[0].pageNumber);
      expect(tocEntry?.pageCount).toBe(slices[slices.length - 1].pageNumber - slices[0].pageNumber + 1);
      expect(tocEntry?.itemCount).toBe(slices[0].total);
    }

    const mapCategorySlices = (categoryId: string) =>
      seenSectionsByCategory.get(categoryId)?.map((slice) => ({
        pageNumber: slice.pageNumber,
        isContinuation: slice.isContinuation,
        startDishIndex: slice.startDishIndex,
        count: slice.count,
        total: slice.total,
      }));

    expect(mapCategorySlices('specials')).toEqual([
      { pageNumber: 12, isContinuation: false, startDishIndex: 0, count: 4, total: 27 },
      { pageNumber: 13, isContinuation: true, startDishIndex: 4, count: 6, total: 27 },
      { pageNumber: 14, isContinuation: true, startDishIndex: 10, count: 6, total: 27 },
      { pageNumber: 15, isContinuation: true, startDishIndex: 16, count: 6, total: 27 },
      { pageNumber: 16, isContinuation: true, startDishIndex: 22, count: 5, total: 27 },
    ]);

    expect(mapCategorySlices('desserts')).toEqual([
      { pageNumber: 22, isContinuation: false, startDishIndex: 0, count: 6, total: 18 },
      { pageNumber: 23, isContinuation: true, startDishIndex: 6, count: 6, total: 18 },
      { pageNumber: 24, isContinuation: true, startDishIndex: 12, count: 6, total: 18 },
    ]);

    expect(mapCategorySlices('drinks')).toEqual([
      { pageNumber: 25, isContinuation: false, startDishIndex: 0, count: 6, total: 8 },
      { pageNumber: 26, isContinuation: true, startDishIndex: 6, count: 2, total: 8 },
    ]);

    const backCoverToc = layout.tocEntries.find((entry) => entry.kind === 'back-cover');
    expect(backCoverToc?.pageNumber).toBe(layout.totalPages);
  });

  it('merges consecutive bookModel category slices identically regardless of model dishesPerPage', () => {
    const defaultModel = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
      dishesPerPage: 6,
    });
    const smallSliceModel = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
      dishesPerPage: 2,
    });

    const groupsA = extractOrderedCategoryGroups(defaultModel);
    const groupsB = extractOrderedCategoryGroups(smallSliceModel);
    expect(groupsA).toEqual(groupsB);

    const layoutA = buildDigitalBookPdfLayout(defaultModel);
    const layoutB = buildDigitalBookPdfLayout(smallSliceModel);
    expect(layoutA).toEqual(layoutB);
  });

  it('prevents orphaned category headers when remaining space fits < SECTION_GAP + header + 1 row and appends when it fits', () => {
    const categories: Category[] = [
      { id: 'c1', name: 'ប្រភេទ ១', order: 1 },
      { id: 'c2', name: 'ប្រភេទ ២', order: 2 },
      { id: 'c3', name: 'ប្រភេទ ៣', order: 3 },
      { id: 'c4', name: 'ប្រភេទ ៤', order: 4 },
    ];
    // c1 (1 row = 514px) + gap (24px) + c2 (1 row = 514px) = 1052px -> 500px left < 538px needed for c3.
    const dishes: Dish[] = [
      ...makeDishes('c1', 2, 1),
      ...makeDishes('c2', 2, 10),
      ...makeDishes('c3', 2, 20),
      ...makeDishes('c4', 4, 30),
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages: [],
    });
    const layout = buildDigitalBookPdfLayout(model);

    const flowPages = layout.pages.filter((p) => p.kind === 'category-flow');
    expect(flowPages).toHaveLength(2);

    // Page 1 (PDF p3): c1 + c2
    expect(flowPages[0].pageNumber).toBe(3);
    expect(flowPages[0].sections.map((s) => s.category.id)).toEqual(['c1', 'c2']);
    const p1Bottom = flowPages[0].sections[1].y + flowPages[0].sections[1].height;
    const p1Remaining = INNER_BODY_BOTTOM - p1Bottom;
    expect(p1Remaining).toBeLessThan(SECTION_GAP + SECTION_HEADER_HEIGHT + DISH_ROW_HEIGHT);

    // Page 2 (PDF p4): c3 (514px) + gap (24px) + c4 (2 rows = 964px) = 1502px <= 1552px.
    expect(flowPages[1].pageNumber).toBe(4);
    expect(flowPages[1].sections.map((s) => s.category.id)).toEqual(['c3', 'c4']);
    expect(flowPages[1].sections[1].rows).toHaveLength(2);
    expect(flowPages[1].sections[1].y).toBe(
      INNER_BODY_TOP + SECTION_HEADER_HEIGHT + DISH_ROW_HEIGHT + SECTION_GAP,
    );
    expect(
      flowPages[1].sections[1].y + flowPages[1].sections[1].height,
    ).toBe(
      INNER_BODY_TOP +
        SECTION_HEADER_HEIGHT +
        DISH_ROW_HEIGHT +
        SECTION_GAP +
        SECTION_HEADER_HEIGHT +
        DISH_ROW_HEIGHT * 2 +
        DISH_ROW_GAP,
    );

    expect(layout.tocEntries.map((e) => [e.id, e.pageNumber, e.pageCount])).toEqual([
      ['cover', 1, 1],
      ['category-c1', 3, 1],
      ['category-c2', 3, 1],
      ['category-c3', 4, 1],
      ['category-c4', 4, 1],
      ['back-cover', 5, 1],
    ]);
  });

  it('handles minimal 3-page models and empty models cleanly', () => {
    const minimalModel = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: [],
      packages: [],
    });
    const minimalLayout = buildDigitalBookPdfLayout(minimalModel);
    expect(minimalLayout.totalPages).toBe(3);
    expect(minimalLayout.pages.map((p) => p.kind)).toEqual(['cover', 'toc', 'back-cover']);
    expect(minimalLayout.tocEntries.map((e) => [e.kind, e.pageNumber])).toEqual([
      ['cover', 1],
      ['back-cover', 3],
    ]);

    const emptyLayout = buildDigitalBookPdfLayout({
      ...minimalModel,
      pages: [],
      totalPages: 0,
    });
    expect(emptyLayout.totalPages).toBe(0);
    expect(emptyLayout.pages).toEqual([]);
  });
});
