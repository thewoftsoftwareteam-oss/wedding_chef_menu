import type { Category, Dish, ShopInfo, WeddingPackage } from '../../types/menu';
import { groupDishesByCategory, type CategoryDishGroup } from '../menu/filterDishes';
import { resolvePublishedPackages } from '../packages/resolvePackages';

const DEFAULT_DISHES_PER_PAGE = 6;
const DEFAULT_PACKAGES_PER_PAGE = 2;
const MAX_PACKAGE_DISH_LINES_PER_PAGE = 16;

export type BookPackageItem = {
  id: string;
  name: string;
  image: string;
  image960?: string;
  imageAlt: string;
  description?: string;
  dishNames: readonly string[];
};

export type BookTocKind = 'cover' | 'packages' | 'category' | 'back-cover';

export type BookTocEntry = {
  id: string;
  kind: BookTocKind;
  title: string;
  pageNumber: number;
  pageCount: number;
  itemCount?: number;
  categoryId?: string;
};

export type BookCoverPage = {
  kind: 'cover';
  pageNumber: number;
  totalPages: number;
  shopInfo: ShopInfo;
  packageCount: number;
  dishCount: number;
  categoryCount: number;
};

export type BookTocPage = {
  kind: 'toc';
  pageNumber: number;
  totalPages: number;
  entries: readonly BookTocEntry[];
  packageCount: number;
  dishCount: number;
  categoryCount: number;
};

export type BookPackagesPage = {
  kind: 'packages';
  pageNumber: number;
  totalPages: number;
  packages: readonly BookPackageItem[];
  totalPackageCount: number;
  subPageIndex: number;
  subPageTotal: number;
};

export type BookCategoryPage = {
  kind: 'category';
  pageNumber: number;
  totalPages: number;
  category: Category;
  dishes: readonly Dish[];
  categoryDishTotal: number;
  startDishIndex: number;
  subPageIndex: number;
  subPageTotal: number;
};

export type BookBackCoverPage = {
  kind: 'back-cover';
  pageNumber: number;
  totalPages: number;
  shopInfo: ShopInfo;
};

export type BookPage =
  | BookCoverPage
  | BookTocPage
  | BookPackagesPage
  | BookCategoryPage
  | BookBackCoverPage;

export type DigitalBookModel = {
  shopInfo: ShopInfo;
  pages: readonly BookPage[];
  tocEntries: readonly BookTocEntry[];
  totalPages: number;
  packageCount: number;
  dishCount: number;
  categoryCount: number;
};

export type BookChapterKind = 'cover' | 'toc' | 'packages' | 'category' | 'back-cover';

export type BookChapter = {
  id: string;
  kind: BookChapterKind;
  label: string;
  pageNumber: number;
  startPageNumber: number;
  endPageNumber: number;
  categoryId?: string;
};

export type BuildDigitalBookParams = {
  shopInfo: ShopInfo;
  categories: readonly Category[];
  dishes: readonly Dish[];
  packages: readonly WeddingPackage[];
  dishesPerPage?: number;
  packagesPerPage?: number;
};

function normalizePageLimit(value: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(1, Math.trunc(value));
}

function paginatePackageItems(
  items: readonly BookPackageItem[],
  packagesPerPage: number,
): BookPackageItem[][] {
  const chunks: BookPackageItem[][] = [];
  let currentChunk: BookPackageItem[] = [];
  let currentDishLineWeight = 0;

  for (const item of items) {
    const itemWeight = Math.max(1, item.dishNames.length);
    const exceedsCount = currentChunk.length >= packagesPerPage;
    const exceedsWeight = currentDishLineWeight + itemWeight > MAX_PACKAGE_DISH_LINES_PER_PAGE;

    if (currentChunk.length > 0 && (exceedsCount || exceedsWeight)) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentDishLineWeight = 0;
    }

    currentChunk.push(item);
    currentDishLineWeight += itemWeight;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

function paginateCategoryDishes(
  groups: readonly CategoryDishGroup[],
  dishesPerPage: number,
): Array<{
  category: Category;
  dishes: readonly Dish[];
  categoryDishTotal: number;
  startDishIndex: number;
  subPageIndex: number;
  subPageTotal: number;
}> {
  const slices: Array<{
    category: Category;
    dishes: readonly Dish[];
    categoryDishTotal: number;
    startDishIndex: number;
    subPageIndex: number;
    subPageTotal: number;
  }> = [];

  for (const group of groups) {
    const categoryDishTotal = group.dishes.length;
    const subPageTotal = Math.ceil(categoryDishTotal / dishesPerPage);

    for (let subIndex = 0; subIndex < subPageTotal; subIndex += 1) {
      const startDishIndex = subIndex * dishesPerPage;
      slices.push({
        category: group.category,
        dishes: group.dishes.slice(startDishIndex, startDishIndex + dishesPerPage),
        categoryDishTotal,
        startDishIndex,
        subPageIndex: subIndex + 1,
        subPageTotal,
      });
    }
  }

  return slices;
}

export function buildDigitalBookModel({
  shopInfo,
  categories,
  dishes,
  packages,
  dishesPerPage = DEFAULT_DISHES_PER_PAGE,
  packagesPerPage = DEFAULT_PACKAGES_PER_PAGE,
}: BuildDigitalBookParams): DigitalBookModel {
  const safeDishesPerPage = normalizePageLimit(dishesPerPage, DEFAULT_DISHES_PER_PAGE);
  const safePackagesPerPage = normalizePageLimit(packagesPerPage, DEFAULT_PACKAGES_PER_PAGE);

  const publishedPackages = resolvePublishedPackages(packages, dishes);
  const categoryGroups = groupDishesByCategory(dishes, categories);

  const packageItems: BookPackageItem[] = publishedPackages.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    image: pkg.image,
    ...(pkg.image960 ? { image960: pkg.image960 } : {}),
    imageAlt: pkg.imageAlt,
    ...(pkg.description ? { description: pkg.description } : {}),
    dishNames: pkg.dishes.map((dish) => dish.name),
  }));

  const packageChunks = paginatePackageItems(packageItems, safePackagesPerPage);
  const categorySlices = paginateCategoryDishes(categoryGroups, safeDishesPerPage);

  const packageCount = packageItems.length;
  const categoryCount = categoryGroups.length;
  const dishCount = categoryGroups.reduce((sum, group) => sum + group.dishes.length, 0);

  const totalPages = 2 + packageChunks.length + categorySlices.length + 1;

  const tocEntries: BookTocEntry[] = [
    {
      id: 'cover',
      kind: 'cover',
      title: 'ក្របមុខ',
      pageNumber: 1,
      pageCount: 1,
    },
  ];

  let nextPageNumber = 3;

  if (packageChunks.length > 0) {
    tocEntries.push({
      id: 'packages',
      kind: 'packages',
      title: 'កញ្ចប់ម្ហូបរោងការ',
      pageNumber: nextPageNumber,
      pageCount: packageChunks.length,
      itemCount: packageCount,
    });
    nextPageNumber += packageChunks.length;
  }

  for (const group of categoryGroups) {
    const groupPageCount = Math.ceil(group.dishes.length / safeDishesPerPage);
    tocEntries.push({
      id: `category-${group.category.id}`,
      kind: 'category',
      categoryId: group.category.id,
      title: group.category.name,
      pageNumber: nextPageNumber,
      pageCount: groupPageCount,
      itemCount: group.dishes.length,
    });
    nextPageNumber += groupPageCount;
  }

  tocEntries.push({
    id: 'back-cover',
    kind: 'back-cover',
    title: 'ទំនាក់ទំនង និងសេវាកម្ម',
    pageNumber: totalPages,
    pageCount: 1,
  });

  const pages: BookPage[] = [
    {
      kind: 'cover',
      pageNumber: 1,
      totalPages,
      shopInfo,
      packageCount,
      dishCount,
      categoryCount,
    },
    {
      kind: 'toc',
      pageNumber: 2,
      totalPages,
      entries: tocEntries,
      packageCount,
      dishCount,
      categoryCount,
    },
  ];

  let pageNumber = 3;

  packageChunks.forEach((chunk, index) => {
    pages.push({
      kind: 'packages',
      pageNumber,
      totalPages,
      packages: chunk,
      totalPackageCount: packageCount,
      subPageIndex: index + 1,
      subPageTotal: packageChunks.length,
    });
    pageNumber += 1;
  });

  for (const slice of categorySlices) {
    pages.push({
      kind: 'category',
      pageNumber,
      totalPages,
      category: slice.category,
      dishes: slice.dishes,
      categoryDishTotal: slice.categoryDishTotal,
      startDishIndex: slice.startDishIndex,
      subPageIndex: slice.subPageIndex,
      subPageTotal: slice.subPageTotal,
    });
    pageNumber += 1;
  }

  pages.push({
    kind: 'back-cover',
    pageNumber,
    totalPages,
    shopInfo,
  });

  return {
    shopInfo,
    pages,
    tocEntries,
    totalPages,
    packageCount,
    dishCount,
    categoryCount,
  };
}

export function getBookChapters(bookModel: DigitalBookModel): BookChapter[] {
  const chapters: BookChapter[] = [];

  for (const page of bookModel.pages) {
    if (page.kind === 'cover') {
      chapters.push({
        id: 'cover',
        kind: 'cover',
        label: 'ក្របមុខ',
        pageNumber: page.pageNumber,
        startPageNumber: page.pageNumber,
        endPageNumber: page.pageNumber,
      });
      continue;
    }

    if (page.kind === 'toc') {
      chapters.push({
        id: 'toc',
        kind: 'toc',
        label: 'មាតិកា',
        pageNumber: page.pageNumber,
        startPageNumber: page.pageNumber,
        endPageNumber: page.pageNumber,
      });
      continue;
    }

    if (page.kind === 'packages') {
      const last = chapters[chapters.length - 1];
      if (last && last.kind === 'packages') {
        last.endPageNumber = page.pageNumber;
      } else {
        chapters.push({
          id: 'packages',
          kind: 'packages',
          label: 'កញ្ចប់ម្ហូបរោងការ',
          pageNumber: page.pageNumber,
          startPageNumber: page.pageNumber,
          endPageNumber: page.pageNumber,
        });
      }
      continue;
    }

    if (page.kind === 'category') {
      const last = chapters[chapters.length - 1];
      if (last && last.kind === 'category' && last.categoryId === page.category.id) {
        last.endPageNumber = page.pageNumber;
      } else {
        chapters.push({
          id: `category-${page.category.id}`,
          kind: 'category',
          label: page.category.name,
          pageNumber: page.pageNumber,
          startPageNumber: page.pageNumber,
          endPageNumber: page.pageNumber,
          categoryId: page.category.id,
        });
      }
      continue;
    }

    chapters.push({
      id: 'back-cover',
      kind: 'back-cover',
      label: 'ទំនាក់ទំនង',
      pageNumber: page.pageNumber,
      startPageNumber: page.pageNumber,
      endPageNumber: page.pageNumber,
    });
  }

  return chapters;
}
