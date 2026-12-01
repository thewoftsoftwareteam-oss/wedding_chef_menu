import type { Category, Dish, ShopInfo } from '../../types/menu';
import type {
  BookBackCoverPage,
  BookCoverPage,
  BookPackagesPage,
  BookTocEntry,
  BookTocPage,
  DigitalBookModel,
} from './bookModel';

export const INNER_BODY_TOP = 102;
export const INNER_BODY_BOTTOM = 1654;
export const INNER_BODY_USABLE_HEIGHT = INNER_BODY_BOTTOM - INNER_BODY_TOP;
export const SECTION_GAP = 24;
export const SECTION_HEADER_BOX_HEIGHT = 68;
export const SECTION_HEADER_BOTTOM_GAP = 14;
export const SECTION_HEADER_HEIGHT = SECTION_HEADER_BOX_HEIGHT + SECTION_HEADER_BOTTOM_GAP;
export const DISH_ROW_HEIGHT = 432;
export const DISH_ROW_GAP = 18;
export const DISH_COLUMNS = 2;

export type PdfCategoryGroup = {
  category: Category;
  dishes: readonly Dish[];
  categoryDishTotal: number;
};

export type CategoryFlowSection = {
  category: Category;
  dishes: readonly Dish[];
  categoryDishTotal: number;
  startDishIndex: number;
  isContinuation: boolean;
  y: number;
  headerHeight: number;
  rows: readonly (readonly Dish[])[];
  height: number;
};

export type BookCategoryFlowPage = {
  kind: 'category-flow';
  pageNumber: number;
  totalPages: number;
  sections: readonly CategoryFlowSection[];
};

export type BookPdfPage =
  | BookCoverPage
  | BookTocPage
  | BookPackagesPage
  | BookCategoryFlowPage
  | BookBackCoverPage;

export type DigitalBookPdfLayout = {
  shopInfo: ShopInfo;
  pages: readonly BookPdfPage[];
  tocEntries: readonly BookTocEntry[];
  totalPages: number;
  packageCount: number;
  dishCount: number;
  categoryCount: number;
};

export function extractOrderedCategoryGroups(bookModel: DigitalBookModel): PdfCategoryGroup[] {
  const groups: Array<{
    category: Category;
    dishes: Dish[];
    categoryDishTotal: number;
  }> = [];

  for (const page of bookModel.pages) {
    if (page.kind !== 'category' || page.dishes.length === 0) {
      continue;
    }

    const last = groups[groups.length - 1];
    if (last && last.category.id === page.category.id) {
      last.dishes.push(...page.dishes);
      last.categoryDishTotal = Math.max(
        last.categoryDishTotal,
        last.dishes.length,
        page.categoryDishTotal,
      );
    } else {
      groups.push({
        category: page.category,
        dishes: [...page.dishes],
        categoryDishTotal: Math.max(page.dishes.length, page.categoryDishTotal),
      });
    }
  }

  return groups;
}

function chunkDishRows(dishes: readonly Dish[]): Dish[][] {
  const rows: Dish[][] = [];
  for (let i = 0; i < dishes.length; i += DISH_COLUMNS) {
    rows.push(dishes.slice(i, i + DISH_COLUMNS));
  }
  return rows;
}

function packCategoryFlowPages(groups: readonly PdfCategoryGroup[]): {
  flowPages: Array<{ sections: CategoryFlowSection[] }>;
  groupPageRanges: Array<{
    group: PdfCategoryGroup;
    firstFlowIndex: number;
    lastFlowIndex: number;
  }>;
} {
  const flowPages: Array<{ sections: CategoryFlowSection[] }> = [];
  const groupPageRanges: Array<{
    group: PdfCategoryGroup;
    firstFlowIndex: number;
    lastFlowIndex: number;
  }> = [];

  let currentSections: CategoryFlowSection[] = [];
  let cursorY = INNER_BODY_TOP;

  const flushCurrentPage = () => {
    if (currentSections.length === 0) {
      return;
    }
    flowPages.push({ sections: currentSections });
    currentSections = [];
    cursorY = INNER_BODY_TOP;
  };

  for (const group of groups) {
    const allRows = chunkDishRows(group.dishes);
    if (allRows.length === 0) {
      continue;
    }

    let firstFlowIndex = -1;
    let lastFlowIndex = -1;
    let rowIndex = 0;
    let placedDishCount = 0;
    let isContinuation = false;

    while (rowIndex < allRows.length) {
      const hasExistingSection = currentSections.length > 0;
      const gapBeforeSection = hasExistingSection ? SECTION_GAP : 0;
      const minNeededToStart = gapBeforeSection + SECTION_HEADER_HEIGHT + DISH_ROW_HEIGHT;
      const remainingHeight = INNER_BODY_BOTTOM - cursorY;

      // Require space for both the banner and at least one dish row so headers are never orphaned.
      if (minNeededToStart > remainingHeight) {
        flushCurrentPage();
        continue;
      }

      const sectionY = cursorY + gapBeforeSection;
      const sectionStartDishIndex = placedDishCount;
      const firstRow = allRows[rowIndex];
      const sectionRows: Dish[][] = [firstRow];
      const sectionDishes: Dish[] = [...firstRow];
      placedDishCount += firstRow.length;
      rowIndex += 1;

      let sectionHeight = SECTION_HEADER_HEIGHT + DISH_ROW_HEIGHT;
      cursorY = sectionY + sectionHeight;

      while (rowIndex < allRows.length) {
        const nextRowHeight = DISH_ROW_GAP + DISH_ROW_HEIGHT;
        if (nextRowHeight > INNER_BODY_BOTTOM - cursorY) {
          break;
        }
        const row = allRows[rowIndex];
        sectionRows.push(row);
        sectionDishes.push(...row);
        placedDishCount += row.length;
        rowIndex += 1;
        sectionHeight += nextRowHeight;
        cursorY += nextRowHeight;
      }

      const activeFlowIndex = flowPages.length;
      if (firstFlowIndex === -1) {
        firstFlowIndex = activeFlowIndex;
      }
      lastFlowIndex = activeFlowIndex;

      currentSections.push({
        category: group.category,
        dishes: sectionDishes,
        categoryDishTotal: group.categoryDishTotal,
        startDishIndex: sectionStartDishIndex,
        isContinuation,
        y: sectionY,
        headerHeight: SECTION_HEADER_HEIGHT,
        rows: sectionRows,
        height: sectionHeight,
      });

      if (rowIndex < allRows.length) {
        isContinuation = true;
        flushCurrentPage();
      }
    }

    groupPageRanges.push({ group, firstFlowIndex, lastFlowIndex });
  }

  flushCurrentPage();

  return { flowPages, groupPageRanges };
}

export function buildDigitalBookPdfLayout(bookModel: DigitalBookModel): DigitalBookPdfLayout {
  if (bookModel.pages.length === 0) {
    return {
      shopInfo: bookModel.shopInfo,
      pages: [],
      tocEntries: [],
      totalPages: 0,
      packageCount: bookModel.packageCount,
      dishCount: bookModel.dishCount,
      categoryCount: bookModel.categoryCount,
    };
  }

  const coverSource = bookModel.pages.find((page): page is BookCoverPage => page.kind === 'cover');
  const tocSource = bookModel.pages.find((page): page is BookTocPage => page.kind === 'toc');
  const packageSources = bookModel.pages.filter(
    (page): page is BookPackagesPage => page.kind === 'packages',
  );
  const backCoverSource = bookModel.pages.find(
    (page): page is BookBackCoverPage => page.kind === 'back-cover',
  );

  const categoryGroups = extractOrderedCategoryGroups(bookModel);
  const { flowPages, groupPageRanges } = packCategoryFlowPages(categoryGroups);

  const preCategoryCount = (coverSource ? 1 : 0) + (tocSource ? 1 : 0) + packageSources.length;
  const totalPages = preCategoryCount + flowPages.length + (backCoverSource ? 1 : 0);

  const tocEntries: BookTocEntry[] = [];
  const pages: BookPdfPage[] = [];
  let pageNumber = 1;

  if (coverSource) {
    tocEntries.push({
      id: 'cover',
      kind: 'cover',
      title: 'ក្របមុខ',
      pageNumber,
      pageCount: 1,
    });
    pages.push({
      ...coverSource,
      pageNumber,
      totalPages,
    });
    pageNumber += 1;
  }

  let tocPageSlotIndex = -1;
  if (tocSource) {
    tocPageSlotIndex = pages.length;
    pages.push({
      ...tocSource,
      pageNumber,
      totalPages,
      entries: tocEntries,
    });
    pageNumber += 1;
  }

  if (packageSources.length > 0) {
    tocEntries.push({
      id: 'packages',
      kind: 'packages',
      title: 'កញ្ចប់ម្ហូបរោងការ',
      pageNumber,
      pageCount: packageSources.length,
      itemCount: bookModel.packageCount,
    });

    for (const pkgPage of packageSources) {
      pages.push({
        ...pkgPage,
        pageNumber,
        totalPages,
      });
      pageNumber += 1;
    }
  }

  const flowStartPageNumber = pageNumber;
  for (const range of groupPageRanges) {
    tocEntries.push({
      id: `category-${range.group.category.id}`,
      kind: 'category',
      categoryId: range.group.category.id,
      title: range.group.category.name,
      pageNumber: flowStartPageNumber + range.firstFlowIndex,
      pageCount: range.lastFlowIndex - range.firstFlowIndex + 1,
      itemCount: range.group.categoryDishTotal,
    });
  }

  for (const flowPage of flowPages) {
    pages.push({
      kind: 'category-flow',
      pageNumber,
      totalPages,
      sections: flowPage.sections,
    });
    pageNumber += 1;
  }

  if (backCoverSource) {
    tocEntries.push({
      id: 'back-cover',
      kind: 'back-cover',
      title: 'ទំនាក់ទំនង និងសេវាកម្ម',
      pageNumber,
      pageCount: 1,
    });
    pages.push({
      ...backCoverSource,
      pageNumber,
      totalPages,
    });
  }

  if (tocPageSlotIndex !== -1 && tocSource) {
    pages[tocPageSlotIndex] = {
      ...tocSource,
      pageNumber: tocPageSlotIndex + 1,
      totalPages,
      entries: tocEntries,
    };
  }

  return {
    shopInfo: bookModel.shopInfo,
    pages,
    tocEntries,
    totalPages,
    packageCount: bookModel.packageCount,
    dishCount: bookModel.dishCount,
    categoryCount: bookModel.categoryCount,
  };
}
