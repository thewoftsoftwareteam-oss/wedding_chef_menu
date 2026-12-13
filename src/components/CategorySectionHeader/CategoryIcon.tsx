import type { ReactNode } from 'react';

type CategoryIconProps = {
  categoryId: string;
  className?: string;
};

const CATEGORY_ICON_SHAPES = new Map<string, ReactNode>([
  [
    'appetizers',
    <>
      <path d="M3.5 17h17l-1.6 2.2a2 2 0 0 1-1.6.8H6.7a2 2 0 0 1-1.6-.8L3.5 17Z" />
      <circle cx="8.5" cy="13.5" r="2" />
      <circle cx="15.5" cy="13.5" r="2" />
      <circle cx="12" cy="8.5" r="2" />
      <path d="m13.5 7 2.5-3" />
    </>,
  ],
  [
    'salads',
    <>
      <path d="M3.5 12.5h17a8.5 8 0 0 1-17 0Z" />
      <path d="M9 20.5h6" />
      <path d="M7 12.5c-1-3 .5-6 3.5-6.5 1.8 1.5 2 4 1.5 6.5" />
      <path d="M13 12.5c0-2.5 1-5 3.5-6 2 1 2.5 3.5 1.5 6" />
      <path d="M9.5 6.3a2.8 2.8 0 0 1 5 .2" />
    </>,
  ],
  [
    'stir-fries',
    <>
      <path d="M3 12h12.5a6.25 6.25 0 0 1-12.5 0Z" />
      <path d="M15.5 12 21 9.5" />
      <path d="M6.5 8.5 5.5 6" />
      <path d="M9.5 8V5" />
      <path d="M12.5 8.5 13.5 6" />
    </>,
  ],
  [
    'specials',
    <>
      <path d="M2.5 17.5h19" />
      <path d="M5 20h14" />
      <path d="M4.5 17.5a7.5 7.5 0 0 1 15 0" />
      <circle cx="12" cy="8.5" r="1.5" />
      <path d="M8.5 13.5a4.5 4.5 0 0 1 3-3" />
    </>,
  ],
  [
    'soups',
    <>
      <path d="M5 11.5h14v5a4.5 4.5 0 0 1-4.5 4.5h-5A4.5 4.5 0 0 1 5 16.5v-5Z" />
      <path d="M3 13h2" />
      <path d="M19 13h2" />
      <path d="M8.5 8.5c0-1.2 1-1.8 1-3" />
      <path d="M12 8.5c0-1.2 1-1.8 1-3" />
      <path d="M15.5 8.5c0-1.2 1-1.8 1-3" />
    </>,
  ],
  [
    'sides',
    <>
      <path d="M9.2 19.2a3.11 3.11 0 0 1-4.4-4.4l10-10a3.11 3.11 0 0 1 4.4 4.4l-10 10Z" />
      <path d="m12 8.2 2 2" />
      <path d="m10 10.2 2 2" />
      <path d="m8 12.2 2 2" />
    </>,
  ],
  [
    'rice',
    <>
      <path d="M3.5 12h17a8.5 8 0 0 1-17 0Z" />
      <path d="M9 20h6" />
      <path d="M6 12a6 5 0 0 1 12 0" />
      <path d="M13.5 6.3 19.5 3.5" />
      <path d="M15.8 8.3 20.8 6.5" />
    </>,
  ],
  [
    'desserts',
    <>
      <path d="M4 11.5h16v6.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-6.5Z" />
      <path d="M4 11.5C6.5 8 11.5 6.5 15 6.5l5 5" />
      <path d="M4 15.5h16" />
      <circle cx="15" cy="4.7" r="1.7" />
      <path d="M16.2 3.5 17.8 2.2" />
    </>,
  ],
  [
    'drinks',
    <>
      <path d="M5.5 8h13" />
      <path d="M7.5 8a4.5 3.5 0 0 1 9 0" />
      <path d="M12.5 4.5 14 2.5h3.5" />
      <path d="M6.5 8 8 19.5a1.5 1.5 0 0 0 1.5 1.5h5a1.5 1.5 0 0 0 1.5-1.5L17.5 8" />
      <path d="M7.1 12.5h9.8" />
      <path d="M7.6 16.5h8.8" />
    </>,
  ],
]);

const DEFAULT_ICON_SHAPE: ReactNode = (
  <>
    <path d="M6.5 3.5v4.5a2 2 0 0 0 4 0V3.5" />
    <path d="M8.5 3.5v17" />
    <path d="M17.5 3.5v17" />
    <path d="M17.5 3.5c-2.2.8-3 3.5-3 7.5h3" />
  </>
);

export function CategoryIcon({ categoryId, className }: CategoryIconProps) {
  const matchedShape = CATEGORY_ICON_SHAPES.get(categoryId);
  const iconKey = matchedShape ? categoryId : 'default';

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-category-icon={iconKey}
    >
      {matchedShape ?? DEFAULT_ICON_SHAPE}
    </svg>
  );
}
