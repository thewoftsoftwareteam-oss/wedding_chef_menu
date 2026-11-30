import { describe, expect, it } from 'vitest';
import {
  resolveScrollSpyCategoryId,
  type CategorySectionRect,
} from './categoryScrollSpy';

const SAMPLE_SECTIONS: CategorySectionRect[] = [
  { categoryId: 'stir-fry', top: -320, bottom: 260, height: 580 },
  { categoryId: 'soups', top: 284, bottom: 860, height: 576 },
  { categoryId: 'desserts', top: 884, bottom: 1080, height: 196 },
];

describe('resolveScrollSpyCategoryId', () => {
  it('returns null when sections are empty or all unmeasured (height <= 0)', () => {
    expect(
      resolveScrollSpyCategoryId({
        sections: [],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 300,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBeNull();

    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'stir-fry', top: 0, bottom: 0, height: 0 },
          { categoryId: 'soups', top: 100, bottom: 90, height: -10 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 300,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBeNull();
  });

  it('filters out unmeasured sections before evaluating measured ones', () => {
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'empty-cat', top: 0, bottom: 0, height: 0 },
          { categoryId: 'soups', top: 180, bottom: 640, height: 460 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 400,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('soups');
  });

  it('returns null when first measured section is still below activationY', () => {
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'stir-fry', top: 250, bottom: 800, height: 550 },
          { categoryId: 'soups', top: 824, bottom: 1400, height: 576 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 0,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBeNull();
  });

  it('returns the last measured section whose top <= activationY (including exact boundary)', () => {
    expect(
      resolveScrollSpyCategoryId({
        sections: SAMPLE_SECTIONS,
        activationY: 200,
        stickyBottom: 168,
        scrollY: 500,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('stir-fry');

    expect(
      resolveScrollSpyCategoryId({
        sections: SAMPLE_SECTIONS,
        activationY: 284,
        stickyBottom: 252,
        scrollY: 600,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('soups');

    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'a', top: 100, bottom: 150, height: 50 },
          { categoryId: 'b', top: 100, bottom: 200, height: 100 },
        ],
        activationY: 100,
        stickyBottom: 68,
        scrollY: 200,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('b');
  });

  it('activates a visible short trailing category at the bottom of a scrollable document within 4px tolerance', () => {
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'stir-fry', top: -900, bottom: -200, height: 700 },
          { categoryId: 'soups', top: 120, bottom: 520, height: 400 },
          { categoryId: 'desserts', top: 544, bottom: 760, height: 216 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 1596,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('desserts');

    // Beyond 4px from bottom, normal activationY rule still picks soups.
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'stir-fry', top: -900, bottom: -200, height: 700 },
          { categoryId: 'soups', top: 120, bottom: 520, height: 400 },
          { categoryId: 'desserts', top: 544, bottom: 760, height: 216 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 1595,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('soups');
  });

  it('does not trigger bottom-of-page fallback at scrollY = 0, on non-scrollable pages, or when last section is off-screen', () => {
    // scrollY === 0 even if scrollY + viewportHeight >= scrollHeight
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'soups', top: 260, bottom: 560, height: 300 },
          { categoryId: 'desserts', top: 580, bottom: 740, height: 160 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 0,
        viewportHeight: 800,
        scrollHeight: 800,
      }),
    ).toBeNull();

    // Non-scrollable page (scrollHeight <= viewportHeight) even with non-zero scrollY
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'soups', top: 120, bottom: 520, height: 400 },
          { categoryId: 'desserts', top: 540, bottom: 720, height: 180 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 10,
        viewportHeight: 800,
        scrollHeight: 800,
      }),
    ).toBe('soups');

    // Last section still completely below viewport (top >= viewportHeight)
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'soups', top: 120, bottom: 780, height: 660 },
          { categoryId: 'desserts', top: 800, bottom: 960, height: 160 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 1600,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('soups');

    // Unmeasured trailing category is ignored, so the last measured visible section wins at bottom
    expect(
      resolveScrollSpyCategoryId({
        sections: [
          { categoryId: 'stir-fry', top: -600, bottom: -100, height: 500 },
          { categoryId: 'soups', top: 320, bottom: 720, height: 400 },
          { categoryId: 'empty-tail', top: 750, bottom: 750, height: 0 },
        ],
        activationY: 200,
        stickyBottom: 168,
        scrollY: 1600,
        viewportHeight: 800,
        scrollHeight: 2400,
      }),
    ).toBe('soups');
  });
});
