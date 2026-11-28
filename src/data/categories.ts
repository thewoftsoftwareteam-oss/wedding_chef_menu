import type { Category } from '../types/menu';

// Owner-confirmed category taxonomy; `rice` and `desserts` stay intentionally empty pending owner dishes.
export const CATEGORIES: readonly Category[] = [
  { id: 'appetizers', name: 'អាហារសាមគ្គី', order: 1 },
  { id: 'salads', name: 'ញាំ ភ្លា', order: 2 },
  { id: 'specials', name: 'ដុត ចំហុយ អាំង', order: 3 },
  { id: 'stir-fries', name: 'ឆា', order: 4 },
  { id: 'soups', name: 'សម្ល ស៊ុប', order: 5 },
  { id: 'rice', name: 'បាយស បាយឆា', order: 6 },
  { id: 'desserts', name: 'បង្អែម', order: 7 },
];
