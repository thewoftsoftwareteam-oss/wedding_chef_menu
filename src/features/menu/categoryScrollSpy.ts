export type CategorySectionRect = {
  categoryId: string;
  top: number;
  bottom: number;
  height: number;
};

export type ResolveScrollSpyParams = {
  sections: readonly CategorySectionRect[];
  activationY: number;
  stickyBottom: number;
  scrollY: number;
  viewportHeight: number;
  scrollHeight: number;
};

const BOTTOM_EDGE_TOLERANCE_PX = 4;

export function resolveScrollSpyCategoryId({
  sections,
  activationY,
  stickyBottom,
  scrollY,
  viewportHeight,
  scrollHeight,
}: ResolveScrollSpyParams): string | null {
  // Ignore unmeasured rects (such as unmocked jsdom elements) so zero-height layout never activates a category.
  const measuredSections = sections.filter(
    (section) =>
      Number.isFinite(section.height) &&
      Number.isFinite(section.top) &&
      Number.isFinite(section.bottom) &&
      section.height > 0,
  );

  if (measuredSections.length === 0) {
    return null;
  }

  const last = measuredSections[measuredSections.length - 1];
  // Short trailing categories may not reach activationY before hitting the bottom of the page.
  if (
    scrollY > 0 &&
    scrollHeight > viewportHeight &&
    scrollY + viewportHeight >= scrollHeight - BOTTOM_EDGE_TOLERANCE_PX &&
    last.top < viewportHeight &&
    last.bottom > stickyBottom
  ) {
    return last.categoryId;
  }

  if (measuredSections[0].top > activationY) {
    return null;
  }

  for (let index = measuredSections.length - 1; index >= 0; index -= 1) {
    if (measuredSections[index].top <= activationY) {
      return measuredSections[index].categoryId;
    }
  }

  return null;
}
