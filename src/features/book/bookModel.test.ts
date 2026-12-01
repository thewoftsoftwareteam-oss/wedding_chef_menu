import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../../data/categories';
import { DISHES } from '../../data/dishes';
import { WEDDING_PACKAGES } from '../../data/packages';
import { SITE_INFO } from '../../data/site';
import type { Category, Dish, WeddingPackage } from '../../types/menu';
import { buildDigitalBookModel, getBookChapters } from './bookModel';

describe('bookModel', () => {
  it('builds a deterministic model from live site data excluding unpublished entries and 175-8', () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });

    const publishedDishes = DISHES.filter((dish) => dish.isPublished);
    const publishedPackages = WEDDING_PACKAGES.filter((pkg) => pkg.isPublished);

    expect(model.packageCount).toBe(publishedPackages.length);
    expect(model.dishCount).toBe(publishedDishes.length);
    expect(model.categoryCount).toBe(CATEGORIES.length);
    expect(model.pages).toHaveLength(model.totalPages);
    expect(model.pages[0].kind).toBe('cover');
    expect(model.pages[1].kind).toBe('toc');
    expect(model.pages[model.pages.length - 1].kind).toBe('back-cover');

    // Every page carries sequential 1-based pageNumber and totalPages
    model.pages.forEach((page, index) => {
      expect(page.pageNumber).toBe(index + 1);
      expect(page.totalPages).toBe(model.totalPages);
    });

    // TOC entries map 1:1 to exact pages
    for (const entry of model.tocEntries) {
      const targetPage = model.pages[entry.pageNumber - 1];
      expect(targetPage).toBeDefined();
      expect(targetPage.kind).toBe(entry.kind);
      if (entry.kind === 'category' && targetPage.kind === 'category') {
        expect(targetPage.category.id).toBe(entry.categoryId);
        expect(targetPage.subPageIndex).toBe(1);
        expect(targetPage.subPageTotal).toBe(entry.pageCount);
        expect(targetPage.categoryDishTotal).toBe(entry.itemCount);
      }
      if (entry.kind === 'packages' && targetPage.kind === 'packages') {
        expect(targetPage.subPageIndex).toBe(1);
        expect(targetPage.subPageTotal).toBe(entry.pageCount);
      }
    }

    // Unpublished entries (dish-75 / 175-8 and all isPublished: false) never appear
    const allDishNames = model.pages.flatMap((page) => {
      if (page.kind === 'category') {
        return page.dishes.map((dish) => dish.name);
      }
      if (page.kind === 'packages') {
        return page.packages.flatMap((pkg) => [...pkg.dishNames]);
      }
      return [];
    });
    expect(allDishNames).not.toContain('175-8');
    expect(allDishNames).not.toContain('ទាខៃ');
    expect(allDishNames).not.toContain('ម្ជូរទឹកដូង');
    expect(allDishNames).not.toContain('បានគាត់ត្រ');
    expect(allDishNames).not.toContain('ខ្ទី');

    // Category continuation slices sum accurately to each category total
    const categoryPagesById = new Map<string, Extract<typeof model.pages[number], { kind: 'category' }>[]>();
    for (const page of model.pages) {
      if (page.kind === 'category') {
        const list = categoryPagesById.get(page.category.id) ?? [];
        list.push(page);
        categoryPagesById.set(page.category.id, list);
      }
    }

    for (const [categoryId, pages] of categoryPagesById.entries()) {
      const expectedDishes = publishedDishes
        .filter((d) => d.categoryId === categoryId)
        .sort((a, b) => a.order - b.order);

      let offset = 0;
      pages.forEach((page, idx) => {
        expect(page.subPageIndex).toBe(idx + 1);
        expect(page.subPageTotal).toBe(pages.length);
        expect(page.startDishIndex).toBe(offset);
        expect(page.categoryDishTotal).toBe(expectedDishes.length);
        offset += page.dishes.length;
      });
      expect(offset).toBe(expectedDishes.length);
    }

    // Zero price or currency symbols anywhere in the serialized book content
    const serialized = JSON.stringify(model);
    expect(serialized).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រ|ទូទាត់/);
  });

  it('splits packages by both packagesPerPage and dish-line weight budget <= 16', () => {
    const sampleDishes: Dish[] = Array.from({ length: 12 }, (_, idx) => ({
      id: `d-${idx + 1}`,
      name: `ម្ហូប ${idx + 1}`,
      categoryId: 'cat-1',
      image: '/images/fallback.webp',
      imageAlt: `ម្ហូប ${idx + 1}`,
      order: idx + 1,
      isPublished: true,
    }));
    const sampleCategories: Category[] = [{ id: 'cat-1', name: 'ប្រភេទទី ១', order: 1 }];
    const heavyPackages: WeddingPackage[] = [
      {
        id: 'pkg-a',
        name: 'ឈុតធំទី ១',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតធំទី ១',
        dishIds: sampleDishes.slice(0, 10).map((d) => d.id),
        order: 1,
        isPublished: true,
      },
      {
        id: 'pkg-b',
        name: 'ឈុតធំទី ២',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតធំទី ២',
        dishIds: sampleDishes.slice(0, 10).map((d) => d.id),
        order: 2,
        isPublished: true,
      },
      {
        id: 'pkg-c',
        name: 'ឈុតតូច',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតតូច',
        dishIds: sampleDishes.slice(0, 4).map((d) => d.id),
        order: 3,
        isPublished: true,
      },
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: sampleCategories,
      dishes: sampleDishes,
      packages: heavyPackages,
      packagesPerPage: 2,
      dishesPerPage: 6,
    });

    const packagePages = model.pages.filter((page) => page.kind === 'packages');
    // pkg-a (10) + pkg-b (10) = 20 > 16 => splits; pkg-b (10) + pkg-c (4) = 14 <= 16 => grouped!
    expect(packagePages).toHaveLength(2);
    expect(packagePages[0].packages.map((p) => p.id)).toEqual(['pkg-a']);
    expect(packagePages[1].packages.map((p) => p.id)).toEqual(['pkg-b', 'pkg-c']);
  });

  it('excludes empty categories, unpublished packages, and unpublished package dishes, and clamps invalid page limits', () => {
    const categories: Category[] = [
      { id: 'empty-cat', name: 'ប្រភេទទទេ', order: 1 },
      { id: 'hidden-cat', name: 'ប្រភេទលាក់', order: 2 },
      { id: 'live-cat', name: 'ម្ហូបឆា', order: 3 },
    ];
    const dishes: Dish[] = [
      {
        id: 'hidden-1',
        name: 'ម្ហូបលាក់',
        categoryId: 'hidden-cat',
        image: '/images/fallback.webp',
        imageAlt: 'ម្ហូបលាក់',
        order: 1,
        isPublished: false,
      },
      {
        id: 'live-1',
        name: 'ឆាខ្ញី',
        categoryId: 'live-cat',
        image: '/images/fallback.webp',
        imageAlt: 'ឆាខ្ញី',
        order: 2,
        isPublished: true,
      },
    ];
    const packages: WeddingPackage[] = [
      {
        id: 'pkg-hidden',
        name: 'ឈុតលាក់',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតលាក់',
        dishIds: ['live-1'],
        order: 1,
        isPublished: false,
      },
      {
        id: 'pkg-live',
        name: 'ឈុតពិត',
        image: '/images/fallback.webp',
        imageAlt: 'ឈុតពិត',
        dishIds: ['live-1', 'hidden-1'],
        order: 2,
        isPublished: true,
      },
    ];

    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories,
      dishes,
      packages,
      dishesPerPage: 0,
      packagesPerPage: -5,
    });

    expect(model.packageCount).toBe(1);
    expect(model.dishCount).toBe(1);
    expect(model.categoryCount).toBe(1);
    expect(model.tocEntries.map((e) => e.title)).toEqual([
      'ក្របមុខ',
      'កញ្ចប់ម្ហូបរោងការ',
      'ម្ហូបឆា',
      'ទំនាក់ទំនង និងសេវាកម្ម',
    ]);
    const pkgPage = model.pages.find((p) => p.kind === 'packages');
    expect(pkgPage?.kind === 'packages' && pkgPage.packages[0].dishNames).toEqual(['ឆាខ្ញី']);
  });

  it('builds a minimal 3-page book when no published packages or dishes exist and generates matching chapters', () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: [],
      packages: [],
    });

    expect(model.totalPages).toBe(3);
    expect(model.pages.map((p) => p.kind)).toEqual(['cover', 'toc', 'back-cover']);
    expect(model.tocEntries.map((e) => [e.kind, e.pageNumber])).toEqual([
      ['cover', 1],
      ['back-cover', 3],
    ]);

    const chapters = getBookChapters(model);
    expect(chapters.map((c) => [c.kind, c.startPageNumber, c.endPageNumber])).toEqual([
      ['cover', 1, 1],
      ['toc', 2, 2],
      ['back-cover', 3, 3],
    ]);
  });

  it('computes contiguous chapter start/end page ranges for multi-page chapters', () => {
    const model = buildDigitalBookModel({
      shopInfo: SITE_INFO,
      categories: CATEGORIES,
      dishes: DISHES,
      packages: WEDDING_PACKAGES,
    });

    const chapters = getBookChapters(model);
    expect(chapters[0]).toMatchObject({ kind: 'cover', startPageNumber: 1, endPageNumber: 1 });
    expect(chapters[1]).toMatchObject({ kind: 'toc', startPageNumber: 2, endPageNumber: 2 });
    expect(chapters[chapters.length - 1]).toMatchObject({
      kind: 'back-cover',
      startPageNumber: model.totalPages,
      endPageNumber: model.totalPages,
    });

    // Contiguous non-overlapping coverage of 1..totalPages
    let expectedStart = 1;
    for (const chapter of chapters) {
      expect(chapter.startPageNumber).toBe(expectedStart);
      expect(chapter.endPageNumber).toBeGreaterThanOrEqual(chapter.startPageNumber);
      expectedStart = chapter.endPageNumber + 1;
    }
    expect(expectedStart).toBe(model.totalPages + 1);
  });
});
